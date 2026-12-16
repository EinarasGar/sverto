use apalis::prelude::Monitor;
use business::jobs::{
    BackfillConnectionJob, CategorizeSyncedTransactionsJob, EmbeddingJob, FileProcessingJob,
    ImportClassifyJob, ImportParseJob, QuickUploadJob, SyncConnectorBindingJob,
};
use business::loader::StartupLoader;
use business::service_collection::embedding_rebuild_service::EmbeddingRebuildService;
use business::service_collection::Services;
use worker::jobs::cron::{
    GenerateChatTitlesJob, RefreshAssetsJob, RefreshOauthTokensJob, SeedAssetHistoryJob,
    SyncConnectorsJob,
};
use worker::jobs::MonitorExt;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();

    observability::initialize_tracing_subscriber("myra_worker");

    let services = Services::new().await?;
    services.connection.run_migrations().await?;

    StartupLoader::load_all().await?;

    let embedding_rebuild = EmbeddingRebuildService::new(&services.create_providers());
    tokio::spawn(async move {
        if let Err(error) = embedding_rebuild.run().await {
            tracing::error!(error = %error, "embedding rebuild stopped; it resumes on the next start");
        }
    });

    tracing::info!("worker starting");

    Monitor::new()
        .register_job::<EmbeddingJob>(&services)
        .register_job::<FileProcessingJob>(&services)
        .register_job::<QuickUploadJob>(&services)
        .register_job::<ImportParseJob>(&services)
        .register_job::<ImportClassifyJob>(&services)
        .register_job::<SyncConnectorBindingJob>(&services)
        .register_job::<BackfillConnectionJob>(&services)
        .register_job::<CategorizeSyncedTransactionsJob>(&services)
        .register_cron::<RefreshAssetsJob>(&services)
        .register_cron::<SeedAssetHistoryJob>(&services)
        .register_cron::<GenerateChatTitlesJob>(&services)
        .register_cron::<SyncConnectorsJob>(&services)
        .register_cron::<RefreshOauthTokensJob>(&services)
        .should_restart(|ctx, error| {
            let attempt = ctx.restarts();
            tracing::error!(
                worker = %ctx.name(),
                attempt,
                error = error as &dyn std::error::Error,
                error.type = "WorkerError",
                "worker exited unexpectedly; restarting"
            );
            attempt < 10
        })
        .run()
        .await?;

    Ok(())
}
