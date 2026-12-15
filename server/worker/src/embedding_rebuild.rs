//! Recomputes stored embeddings after the embedding model changes (see `dal::embedding_rebuild`).
//! Runs once in the background when the worker starts; an interrupted run resumes on the next start.

use ai::config::AiConfig;
use ai::embedding::embed_text;
use dal::embedding_rebuild::{self, PgPool, RebuildItem, RebuildKind, RebuildStart};
use futures::{stream, StreamExt};
use uuid::Uuid;

const BATCH: i64 = 64;
const CONCURRENCY: usize = 4;
/// Stops the run when the provider fails this many times in a row; the next start resumes it.
const MAX_FAILURES_IN_A_ROW: u32 = 10;

/// `provider/model` of the configured embedding model, or `None` when semantic search is off.
pub fn configured_model(config: &AiConfig) -> Option<String> {
    let embedding = config.embedding.as_ref()?;
    Some(format!("{}/{}", embedding.provider.name(), embedding.model))
}

pub fn spawn(pool: PgPool) {
    tokio::spawn(async move {
        if let Err(error) = run(&pool).await {
            tracing::error!(error = %error, "embedding rebuild stopped; it resumes on the next start");
        }
    });
}

async fn run(pool: &PgPool) -> anyhow::Result<()> {
    // Without AI settings or with semantic search off there is nothing to keep in step: vectors
    // left in place stay valid for the model that made them.
    let Ok(config) = AiConfig::try_from_env() else {
        return Ok(());
    };
    let Some(model) = configured_model(&config) else {
        return Ok(());
    };

    let total = match embedding_rebuild::start(pool, &model).await? {
        RebuildStart::UpToDate => {
            tracing::debug!(model = %model, "stored embeddings match the embedding model");
            return Ok(());
        }
        RebuildStart::Pending { items } => items,
    };
    tracing::info!(model = %model, items = total, "recomputing stored embeddings for a new embedding model");

    let mut done = 0u64;
    let mut failures_in_a_row = 0u32;
    for kind in RebuildKind::ALL {
        let (mut after_int, mut after_uuid) = (i32::MIN, Uuid::nil());
        loop {
            let batch =
                embedding_rebuild::next_batch(pool, kind, after_int, after_uuid, BATCH).await?;
            let Some(last) = batch.last() else { break };
            after_int = last.int_id.unwrap_or(after_int);
            after_uuid = last.uuid_id.unwrap_or(after_uuid);

            let results: Vec<(RebuildItem, anyhow::Result<Option<Vec<f32>>>)> = stream::iter(batch)
                .map(|item| {
                    let config = &config;
                    async move {
                        let vector = embed(config, item.text.as_deref()).await;
                        (item, vector)
                    }
                })
                .buffer_unordered(CONCURRENCY)
                .collect()
                .await;

            for (item, vector) in results {
                match vector {
                    Ok(vector) => {
                        embedding_rebuild::finish_item(pool, kind, &item, vector).await?;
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

    if embedding_rebuild::complete_if_done(pool).await? {
        tracing::info!(model = %model, done, "stored embeddings recomputed");
    } else {
        let left = embedding_rebuild::remaining(pool).await?;
        tracing::warn!(
            left,
            "some embeddings could not be recomputed; retrying on the next start"
        );
    }
    Ok(())
}

/// `None` for a row that is gone or has no text: it is cleared and taken off the list.
async fn embed(config: &AiConfig, text: Option<&str>) -> anyhow::Result<Option<Vec<f32>>> {
    let Some(text) = text.filter(|text| !text.trim().is_empty()) else {
        return Ok(None);
    };
    let vector = embed_text(config, text).await?;
    Ok(vector.map(|values| values.iter().map(|&value| value as f32).collect()))
}
