use dal::database_connection::MyraDbConnection;
#[mockall_double::double]
use dal::database_context::MyraDb;
use dal::file_provider::FileProvider;
use dal::job_queue::JobQueueHandle;
use dal::noop_file_provider::NoOpFileProvider;
use dal::pg_notify_connection::PgNotifyConnection;
#[mockall_double::double]
use dal::redis_connection::RedisConnection;
use dal::s3_file_provider::S3FileProvider;
use dal::secrets::{
    LocalEncryptedSecretProvider, NoOpSecretProvider, SecretProvider, VaultSecretProvider,
};
use std::sync::Arc;

pub mod accounts_service;
pub mod ai_action_service;
pub mod ai_chat_service;
pub mod ai_conversation_service;
pub mod ai_data_service;
pub mod ai_embedding_service;
pub mod ai_quick_upload_service;
pub mod ai_tool_service;
pub mod ai_usage_service;
pub mod asset_rates_service;
pub mod asset_service;
pub mod auth_service;
pub mod bank_ingestion_service;
pub mod category_service;
pub mod category_type_service;
pub mod category_validation_service;
pub mod connector_import_service;
pub mod connector_service;
pub mod connector_sync_service;
pub mod embedding_rebuild_service;
pub mod entries_service;
pub mod file_service;
pub mod import_apply_service;
pub mod import_balance_service;
pub mod import_classify_service;
pub mod import_file_service;
pub mod import_link_service;
pub mod import_parse_service;
pub mod import_session_service;
pub mod import_staging_service;
pub mod ledger_export_service;
pub mod ledger_matching_service;
pub mod portfolio_overview_service;
pub mod portfolio_service;
pub mod property_service;
pub mod transaction_group_service;
pub mod transaction_management_service;
pub mod transaction_metadata_service;
pub mod transaction_service;
pub mod user_service;

#[derive(Clone)]
pub struct Services {
    pub connection: MyraDbConnection,
    pub file_provider: Arc<dyn FileProvider>,
    pub redis: RedisConnection,
    pub job_queue: JobQueueHandle,
    pub pg_notify: PgNotifyConnection,
    pub secret_provider: Arc<dyn SecretProvider>,
}

#[derive(Clone)]
pub struct ServiceProviders {
    pub db: MyraDb,
    pub job_queue: JobQueueHandle,
    pub file_provider: Arc<dyn FileProvider>,
    pub redis: RedisConnection,
    pub pg_notify: PgNotifyConnection,
    pub secret_provider: Arc<dyn SecretProvider>,
    pub services: Services,
}

impl Services {
    pub async fn new() -> anyhow::Result<Self> {
        let connection = MyraDbConnection::new().await.unwrap();

        let file_provider: Arc<dyn FileProvider> = match S3FileProvider::new() {
            Ok(provider) => Arc::new(provider),
            Err(e) => {
                tracing::warn!(
                    error = ?e,
                    error.type = "s3_provider_init",
                    "S3 file provider not configured, file uploads disabled"
                );
                Arc::new(NoOpFileProvider)
            }
        };

        let secret_provider: Arc<dyn SecretProvider> = match std::env::var("SECRET_PROVIDER")
            .as_deref()
        {
            Ok("vault") => match VaultSecretProvider::new() {
                Ok(provider) => Arc::new(provider),
                Err(e) => {
                    tracing::warn!(error = ?e, "Vault secret provider init failed, using NoOpSecretProvider");
                    Arc::new(NoOpSecretProvider)
                }
            },
            Ok("local_encrypted") | Err(_) => {
                match LocalEncryptedSecretProvider::new(connection.pool.clone()) {
                    Ok(provider) => Arc::new(provider),
                    Err(e) => {
                        tracing::warn!(
                            error = ?e,
                            "CONNECTOR_ENC_KEY not configured, using NoOpSecretProvider"
                        );
                        Arc::new(NoOpSecretProvider)
                    }
                }
            }
            Ok(other) => {
                tracing::warn!(
                    provider = other,
                    "Unknown SECRET_PROVIDER value, using NoOpSecretProvider"
                );
                Arc::new(NoOpSecretProvider)
            }
        };

        let redis = RedisConnection::new().await;
        let job_queue = JobQueueHandle::new(connection.pool.clone());
        let pg_notify = PgNotifyConnection::new(connection.pool.clone());

        Ok(Services {
            connection,
            file_provider,
            redis,
            job_queue,
            pg_notify,
            secret_provider,
        })
    }

    pub fn create_providers(&self) -> ServiceProviders {
        ServiceProviders {
            db: MyraDb::new(self.connection.clone()),
            job_queue: self.job_queue.clone(),
            file_provider: self.file_provider.clone(),
            redis: self.redis.clone(),
            pg_notify: self.pg_notify.clone(),
            secret_provider: self.secret_provider.clone(),
            services: self.clone(),
        }
    }

    pub fn get_job_queue_instance(&self) -> JobQueueHandle {
        self.job_queue.clone()
    }
}
