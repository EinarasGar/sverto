use axum::{
    extract::{FromRef, FromRequestParts},
    http::{request::Parts, StatusCode},
};

use business::service_collection::{
    accounts_service::AccountsService, ai_chat_service::AiChatService,
    asset_rates_service::AssetRatesService, asset_service::AssetsService,
    auth_service::AuthService, category_service::CategoryService,
    category_type_service::CategoryTypeService, entries_service::EntriesService,
    portfolio_overview_service::PortfolioOverviewService, portfolio_service::PortfolioService,
    transaction_group_service::TransactionGroupService,
    transaction_management_service::TransactionManagementService,
    transaction_metadata_service::TransactionMetadataService,
    transaction_service::TransactionService, user_service::UsersService,
};

use paste::paste;

#[derive(Clone)]
pub(crate) struct AppState {
    pub(crate) services_collection: business::service_collection::Services,
}

macro_rules! service_state {
    ($service:ident) => {
        paste! {

            #[allow(dead_code)]
            pub struct [<$service State>](pub $service);

            impl FromRef<AppState> for $service {
                fn from_ref(state: &AppState) -> $service {
                    let providers = state.services_collection.create_providers();
                    <$service>::new(&providers)
                }
            }

            impl<S> FromRequestParts<S> for [<$service State>]
            where
                $service: FromRef<S>,
                S: Send + Sync,
            {
                type Rejection = (StatusCode, String);

                async fn from_request_parts(
                    _parts: &mut Parts,
                    state: &S,
                ) -> Result<Self, Self::Rejection> {
                    let conn = <$service>::from_ref(state);
                    Ok(Self(conn))
                }
            }
        }
    };
}

service_state!(UsersService);
service_state!(AuthService);
service_state!(TransactionService);
service_state!(TransactionManagementService);
service_state!(TransactionGroupService);
service_state!(TransactionMetadataService);
service_state!(PortfolioService);
service_state!(AssetsService);
service_state!(AssetRatesService);
service_state!(PortfolioOverviewService);
service_state!(EntriesService);
service_state!(AccountsService);
service_state!(CategoryService);
service_state!(CategoryTypeService);
service_state!(AiChatService);

use business::service_collection::file_service::FileService;
service_state!(FileService);

use business::service_collection::import_session_service::ImportSessionService;
service_state!(ImportSessionService);

use business::service_collection::import_classify_service::ImportClassifyService;
service_state!(ImportClassifyService);

use business::service_collection::import_file_service::ImportFileService;
service_state!(ImportFileService);

use business::service_collection::import_link_service::ImportLinkService;
service_state!(ImportLinkService);

use business::service_collection::import_staging_service::ImportStagingService;
service_state!(ImportStagingService);
use business::service_collection::import_apply_service::ImportApplyService;
service_state!(ImportApplyService);

use business::service_collection::import_balance_service::ImportBalanceService;
service_state!(ImportBalanceService);

use business::service_collection::ledger_export_service::LedgerExportService;
service_state!(LedgerExportService);

use business::service_collection::ai_conversation_service::AiConversationService;
service_state!(AiConversationService);

use business::service_collection::ai_quick_upload_service::AiQuickUploadService;
service_state!(AiQuickUploadService);

use business::service_collection::ai_usage_service::AiUsageService;
service_state!(AiUsageService);

use business::service_collection::ai_tool_service::AiToolService;
service_state!(AiToolService);

use business::service_collection::connector_import_service::ConnectorImportService;
service_state!(ConnectorImportService);
use business::service_collection::connector_service::ConnectorService;
service_state!(ConnectorService);
use business::service_collection::connector_sync_service::ConnectorSyncService;
service_state!(ConnectorSyncService);

use business::service_collection::property_service::PropertyService;
service_state!(PropertyService);

use business::service_collection::bank_ingestion_service::BankIngestionService;
service_state!(BankIngestionService);
