use async_trait::async_trait;

use crate::models::account::ProviderAccount;
use crate::port::{Connector, ConnectorStore};
use crate::provider::{CredentialSource, Provider, ProviderKind};
use crate::Result;

pub struct NotificationsProvider;

#[async_trait]
impl Provider for NotificationsProvider {
    fn kind(&self) -> ProviderKind {
        ProviderKind::Notifications
    }

    async fn build_connector(
        &self,
        _provider_account_id: &str,
        _credential: CredentialSource,
        _store: &dyn ConnectorStore,
    ) -> Result<Box<dyn Connector>> {
        anyhow::bail!("payment notifications are sent by the device, not fetched")
    }

    fn resolve_provider_account_id(
        &self,
        _client_value: Option<String>,
        _store: &dyn ConnectorStore,
    ) -> Result<String> {
        anyhow::bail!("payment notifications link accounts as payments arrive")
    }

    async fn list_accounts(&self, _store: &dyn ConnectorStore) -> Result<Vec<ProviderAccount>> {
        Ok(Vec::new())
    }
}
