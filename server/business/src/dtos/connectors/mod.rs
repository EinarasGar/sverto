pub mod connector_binding_dto;
pub mod connector_connection_dto;
pub mod connector_import_dto;
pub mod connector_sync_dto;
pub mod held_transaction_dto;
pub mod notification_capture_dto;
pub mod oauth_session_dto;
pub mod provider_account_dto;
pub mod provider_account_transaction_dto;

pub use connector_binding_dto::*;
pub use connector_connection_dto::*;
pub use connector_import_dto::*;
pub use connector_sync_dto::*;
pub use held_transaction_dto::*;
pub use notification_capture_dto::*;
pub use oauth_session_dto::*;
pub use provider_account_dto::*;
pub use provider_account_transaction_dto::*;

pub fn is_supported_provider(kind: &str) -> bool {
    kind.parse::<connectors::provider::ProviderKind>().is_ok()
}
