use ai::config::AiConfig;
use ai::embedding::embed_text;
#[mockall_double::double]
use dal::database_context::MyraDb;
use dal::models::embedding_rebuild_models::{
    EmbeddingModelStateModel, QueuedAssetModel, QueuedCategoryModel, QueuedDescriptionModel,
};
use dal::queries::{ai_queries, embedding_rebuild_queries as queries};
use futures::{stream, StreamExt};
use pgvector::Vector;
use uuid::Uuid;

/// The model the shipped vectors of the built-in categories come from.
const SHIPPED_MODEL: &str = "gemini/gemini-embedding-2-preview";
const BATCH: u64 = 64;
const CONCURRENCY: usize = 4;
/// Stops the run when the provider fails this many times in a row; the next start resumes it.
const MAX_FAILURES_IN_A_ROW: u32 = 10;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Target {
    Category(i32),
    Asset(i32),
    Group(Uuid),
    Transaction(Uuid),
}

#[derive(Debug, Clone, Copy)]
enum Kind {
    Category,
    Asset,
    Group,
    Transaction,
}

struct Queued {
    target: Target,
    text: Option<String>,
}

/// Vectors from different models cannot be compared, so when the embedding model changes every
/// stored vector is recomputed from a resumable work list. Rows of users with AI turned off are
/// cleared, not recomputed.
#[derive(Clone)]
pub struct EmbeddingRebuildService {
    db: MyraDb,
}

impl EmbeddingRebuildService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        Self {
            db: providers.db.clone(),
        }
    }

    pub async fn run(&self) -> anyhow::Result<()> {
        // Without AI settings or with semantic search off there is nothing to keep in step: vectors
        // left in place stay valid for the model that made them.
        let Ok(config) = AiConfig::try_from_env() else {
            return Ok(());
        };
        let Some(model) = configured_model(&config) else {
            return Ok(());
        };

        let Some(total) = self.start(&model).await? else {
            tracing::debug!(model = %model, "stored embeddings match the embedding model");
            return Ok(());
        };
        tracing::info!(model = %model, items = total, "recomputing stored embeddings for a new embedding model");

        let mut done = 0u64;
        let mut failures_in_a_row = 0u32;
        for kind in [Kind::Category, Kind::Asset, Kind::Group, Kind::Transaction] {
            let (mut after_int, mut after_uuid) = (i32::MIN, Uuid::nil());
            loop {
                let batch = self.queued(kind, after_int, after_uuid).await?;
                let Some(last) = batch.last() else { break };
                match last.target {
                    Target::Category(id) | Target::Asset(id) => after_int = id,
                    Target::Group(id) | Target::Transaction(id) => after_uuid = id,
                }

                let results: Vec<(Target, anyhow::Result<Option<Vec<f32>>>)> = stream::iter(batch)
                    .map(|item| {
                        let config = &config;
                        async move { (item.target, embed(config, item.text.as_deref()).await) }
                    })
                    .buffer_unordered(CONCURRENCY)
                    .collect()
                    .await;

                for (target, vector) in results {
                    match vector {
                        Ok(vector) => {
                            self.finish(target, vector).await?;
                            failures_in_a_row = 0;
                            done += 1;
                        }
                        Err(error) => {
                            failures_in_a_row += 1;
                            tracing::warn!(error = %error, "could not recompute an embedding");
                            if failures_in_a_row >= MAX_FAILURES_IN_A_ROW {
                                anyhow::bail!(
                                    "the embedding provider failed {failures_in_a_row} times in a row"
                                );
                            }
                        }
                    }
                }
                tracing::info!(done, total, "recomputing stored embeddings");
            }
        }

        let left = self.remaining().await?;
        if left == 0 {
            self.db
                .execute(queries::complete_embedding_model_state())
                .await?;
            tracing::info!(model = %model, done, "stored embeddings recomputed");
        } else {
            tracing::warn!(
                left,
                "some embeddings could not be recomputed; retrying on the next start"
            );
        }
        Ok(())
    }

    /// The number of rows to recompute, or `None` when the stored vectors match `model`. On a
    /// model change the work list is filled and the old vectors cleared, in one transaction.
    async fn start(&self, model: &str) -> anyhow::Result<Option<i64>> {
        self.db.start_transaction().await?;
        self.db.execute(queries::lock_embedding_rebuild()).await?;
        let state = self
            .db
            .fetch_optional::<EmbeddingModelStateModel>(queries::get_embedding_model_state())
            .await?;
        let (stored_model, complete) = state
            .map(|state| (state.model, state.complete))
            .unwrap_or_else(|| (SHIPPED_MODEL.to_string(), true));
        if stored_model == model {
            self.db.commit_transaction().await?;
            if complete {
                return Ok(None);
            }
            // Left over from an interrupted run.
            return Ok(Some(self.remaining().await?));
        }

        for query in [
            queries::clear_embedding_rebuild_queue(),
            queries::queue_category_embeddings(),
            queries::queue_asset_embeddings(),
            queries::queue_group_embeddings(),
            queries::queue_transaction_embeddings(),
            queries::clear_category_embeddings(),
            queries::clear_asset_embeddings(),
            queries::clear_group_embeddings(),
            queries::clear_transaction_embeddings(),
            queries::set_embedding_model_state(model.to_string(), false),
        ] {
            self.db.execute(query).await?;
        }
        self.db.commit_transaction().await?;
        Ok(Some(self.remaining().await?))
    }

    async fn queued(
        &self,
        kind: Kind,
        after_int: i32,
        after_uuid: Uuid,
    ) -> anyhow::Result<Vec<Queued>> {
        let items = match kind {
            Kind::Category => self
                .db
                .fetch_all::<QueuedCategoryModel>(queries::get_queued_categories(after_int, BATCH))
                .await?
                .into_iter()
                .map(|row| Queued {
                    target: Target::Category(row.id),
                    text: row
                        .category
                        .zip(row.category_type_name)
                        .map(|(category, kind)| format!("Category: {category} | Type: {kind}")),
                })
                .collect(),
            Kind::Asset => self
                .db
                .fetch_all::<QueuedAssetModel>(queries::get_queued_assets(after_int, BATCH))
                .await?
                .into_iter()
                .map(|row| Queued {
                    target: Target::Asset(row.id),
                    text: row
                        .asset_name
                        .zip(row.ticker)
                        .map(|(name, ticker)| format!("Asset: {name} | Ticker: {ticker}")),
                })
                .collect(),
            Kind::Group => self
                .db
                .fetch_all::<QueuedDescriptionModel>(queries::get_queued_groups(after_uuid, BATCH))
                .await?
                .into_iter()
                .map(|row| Queued {
                    target: Target::Group(row.id),
                    text: row.description,
                })
                .collect(),
            Kind::Transaction => self
                .db
                .fetch_all::<QueuedDescriptionModel>(queries::get_queued_transactions(
                    after_uuid, BATCH,
                ))
                .await?
                .into_iter()
                .map(|row| Queued {
                    target: Target::Transaction(row.id),
                    text: row.description,
                })
                .collect(),
        };
        Ok(items)
    }

    /// Stores the recomputed vector (none for a row that is gone or has no text) and takes the
    /// row off the work list.
    async fn finish(&self, target: Target, vector: Option<Vec<f32>>) -> anyhow::Result<()> {
        let mut statements = Vec::new();
        if let Some(vector) = vector.map(Vector::from) {
            statements.push(match target {
                Target::Category(id) => ai_queries::update_category_embedding(id, vector),
                Target::Asset(id) => ai_queries::update_asset_embedding(id, vector),
                Target::Group(id) => ai_queries::update_transaction_group_embedding(id, vector),
                Target::Transaction(id) => {
                    ai_queries::update_transaction_description_embedding(id, vector)
                }
            });
        }
        statements.push(match target {
            Target::Category(id) => {
                queries::remove_queued_int(queries::QUEUE_KIND_CATEGORY.to_string(), id)
            }
            Target::Asset(id) => {
                queries::remove_queued_int(queries::QUEUE_KIND_ASSET.to_string(), id)
            }
            Target::Group(id) => {
                queries::remove_queued_uuid(queries::QUEUE_KIND_GROUP.to_string(), id)
            }
            Target::Transaction(id) => {
                queries::remove_queued_uuid(queries::QUEUE_KIND_TRANSACTION.to_string(), id)
            }
        });

        self.db.start_transaction().await?;
        for statement in statements {
            self.db.execute(statement).await?;
        }
        self.db.commit_transaction().await?;
        Ok(())
    }

    async fn remaining(&self) -> anyhow::Result<i64> {
        Ok(self
            .db
            .fetch_one_scalar::<i64>(queries::count_embedding_rebuild_queue())
            .await?)
    }
}

fn configured_model(config: &AiConfig) -> Option<String> {
    let embedding = config.embedding.as_ref()?;
    Some(format!("{}/{}", embedding.provider.name(), embedding.model))
}

async fn embed(config: &AiConfig, text: Option<&str>) -> anyhow::Result<Option<Vec<f32>>> {
    let Some(text) = text.filter(|text| !text.trim().is_empty()) else {
        return Ok(None);
    };
    let vector = embed_text(config, text).await?;
    Ok(vector.map(|values| values.iter().map(|&value| value as f32).collect()))
}
