use ai::config::AiConfig;
use ai::embedding::embed_text;
use async_trait::async_trait;
use business::jobs::EmbeddingJob;
use business::service_collection::ai_embedding_service::AiEmbeddingService;
use business::service_collection::user_service::UsersService;
use business::service_collection::ServiceProviders;

use crate::jobs::WorkerJob;
use crate::retry::RetryPolicy;

#[async_trait]
impl WorkerJob for EmbeddingJob {
    const NAME: &'static str = "embedding";

    fn retry_policy() -> RetryPolicy {
        RetryPolicy::fire_and_forget()
    }

    #[tracing::instrument(level = "debug", skip_all)]
    async fn run(&self, providers: &ServiceProviders) -> anyhow::Result<()> {
        let (EmbeddingJob::Transaction { user_id, .. }
        | EmbeddingJob::Group { user_id, .. }
        | EmbeddingJob::Asset { user_id, .. }
        | EmbeddingJob::Category { user_id, .. }) = self;
        if !UsersService::new(providers)
            .is_ai_features_enabled(*user_id)
            .await?
        {
            tracing::debug!("skipping embedding, AI features disabled");
            return Ok(());
        }

        let svc = AiEmbeddingService::new(providers);
        match self {
            EmbeddingJob::Transaction {
                transaction_id,
                text,
                ..
            } => {
                let Some(embedding) = generate_embedding(text).await? else {
                    tracing::debug!("skipping embedding, semantic search is turned off");
                    return Ok(());
                };
                svc.store_transaction_embedding(*transaction_id, embedding)
                    .await
            }
            EmbeddingJob::Group { group_id, text, .. } => {
                let Some(embedding) = generate_embedding(text).await? else {
                    tracing::debug!("skipping embedding, semantic search is turned off");
                    return Ok(());
                };
                svc.store_group_embedding(*group_id, embedding).await
            }
            EmbeddingJob::Asset { asset_id, text, .. } => {
                let Some(embedding) = generate_embedding(text).await? else {
                    tracing::debug!("skipping embedding, semantic search is turned off");
                    return Ok(());
                };
                svc.store_asset_embedding(*asset_id, embedding).await
            }
            EmbeddingJob::Category {
                category_id, text, ..
            } => {
                let Some(embedding) = generate_embedding(text).await? else {
                    tracing::debug!("skipping embedding, semantic search is turned off");
                    return Ok(());
                };
                svc.store_category_embedding(*category_id, embedding).await
            }
        }
    }
}

#[tracing::instrument(level = "debug", skip_all, fields(text_len = text.len()))]
async fn generate_embedding(text: &str) -> anyhow::Result<Option<Vec<f32>>> {
    let config = AiConfig::try_from_env()?;
    let vector = embed_text(&config, text).await?;
    Ok(vector.map(|vec_f64| vec_f64.iter().map(|&x| x as f32).collect()))
}
