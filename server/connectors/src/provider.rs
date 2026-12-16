use std::str::FromStr;

use async_trait::async_trait;
use serde_json::Value;

use crate::enablebanking::provider::EnableBankingProvider;
use crate::models::{account::ProviderAccount, aspsp::Aspsp, transaction::MappedTransaction};
use crate::notifications::provider::NotificationsProvider;
use crate::port::{Connector, ConnectorStore};
use crate::trading212::provider::Trading212Provider;
use crate::truelayer::provider::TrueLayerProvider;
use crate::Result;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProviderKind {
    Trading212,
    TrueLayer,
    EnableBanking,
    Notifications,
}

impl ProviderKind {
    pub fn as_str(self) -> &'static str {
        match self {
            ProviderKind::Trading212 => "trading212",
            ProviderKind::TrueLayer => "truelayer",
            ProviderKind::EnableBanking => "enablebanking",
            ProviderKind::Notifications => "notifications",
        }
    }

    /// Whether this provider exposes bank (ASPSP) discovery used to pick a bank before OAuth.
    pub fn supports_aspsps(self) -> bool {
        matches!(self, ProviderKind::EnableBanking)
    }

    pub fn history_fits_import(self) -> bool {
        match self {
            ProviderKind::EnableBanking | ProviderKind::TrueLayer => true,
            ProviderKind::Trading212 | ProviderKind::Notifications => false,
        }
    }
}

impl FromStr for ProviderKind {
    type Err = anyhow::Error;

    fn from_str(value: &str) -> std::result::Result<Self, Self::Err> {
        match value {
            "trading212" => Ok(ProviderKind::Trading212),
            "truelayer" => Ok(ProviderKind::TrueLayer),
            "enablebanking" => Ok(ProviderKind::EnableBanking),
            "notifications" => Ok(ProviderKind::Notifications),
            other => anyhow::bail!("unknown provider kind: {other}"),
        }
    }
}

pub enum CredentialSource {
    Stored,
    Transient(String),
}

#[derive(Debug, Clone, Default)]
pub struct BeginOauthOptions {
    pub bank_name: Option<String>,
    pub bank_country: Option<String>,
}

#[async_trait]
pub trait Provider: Send + Sync {
    fn kind(&self) -> ProviderKind;

    async fn build_connector(
        &self,
        provider_account_id: &str,
        credential: CredentialSource,
        store: &dyn ConnectorStore,
    ) -> Result<Box<dyn Connector>>;

    fn resolve_provider_account_id(
        &self,
        client_value: Option<String>,
        store: &dyn ConnectorStore,
    ) -> Result<String>;

    async fn list_accounts(&self, store: &dyn ConnectorStore) -> Result<Vec<ProviderAccount>>;

    async fn begin_oauth(
        &self,
        _store: &dyn ConnectorStore,
        _state: &str,
        _redirect_uri: Option<&str>,
        _options: BeginOauthOptions,
    ) -> Result<String> {
        anyhow::bail!("provider does not support OAuth: {}", self.kind().as_str())
    }

    async fn list_aspsps(&self, _store: &dyn ConnectorStore, _country: &str) -> Result<Vec<Aspsp>> {
        anyhow::bail!(
            "provider does not support ASPSP discovery: {}",
            self.kind().as_str()
        )
    }

    async fn complete_oauth(
        &self,
        _store: &dyn ConnectorStore,
        _code: &str,
        _redirect_uri: Option<&str>,
    ) -> Result<Option<time::OffsetDateTime>> {
        anyhow::bail!("provider does not support OAuth: {}", self.kind().as_str())
    }

    fn map_item(&self, _stream: &str, _item: &Value) -> Option<MappedTransaction> {
        None
    }

    /// Maps the items of one stream; a provider overrides this when items only map together.
    fn map_stream(&self, stream: &str, items: &[&Value]) -> Vec<MappedTransaction> {
        items
            .iter()
            .filter_map(|item| self.map_item(stream, item))
            .collect()
    }
}

pub fn map_pages(
    kind: ProviderKind,
    pages: &[crate::models::sync::RawPage],
) -> Vec<crate::models::transaction::ProviderTransaction> {
    let mut streams: Vec<(&str, Vec<&Value>)> = Vec::new();
    for page in pages {
        let Some(items) = page.payload.as_array() else {
            continue;
        };
        let index = match streams
            .iter()
            .position(|(stream, _)| *stream == page.stream)
        {
            Some(index) => index,
            None => {
                streams.push((&page.stream, Vec::new()));
                streams.len() - 1
            }
        };
        streams[index].1.extend(items);
    }
    let provider = kind.provider();
    let mapped: Vec<MappedTransaction> = streams
        .iter()
        .flat_map(|(stream, items)| provider.map_stream(stream, items))
        .collect();

    let mut transactions = Vec::new();
    let mut skipped = Vec::new();
    for item in mapped {
        match item {
            MappedTransaction::Provider(p) => transactions.push(p),
            MappedTransaction::Skipped(s) => skipped.push(s),
        }
    }
    crate::models::transaction::log_skipped(kind.as_str(), &skipped);
    transactions
}

impl ProviderKind {
    pub fn provider(self) -> &'static dyn Provider {
        static TRADING212: Trading212Provider = Trading212Provider;
        static TRUELAYER: TrueLayerProvider = TrueLayerProvider;
        static ENABLEBANKING: EnableBankingProvider = EnableBankingProvider;
        static NOTIFICATIONS: NotificationsProvider = NotificationsProvider;
        match self {
            ProviderKind::Trading212 => &TRADING212,
            ProviderKind::TrueLayer => &TRUELAYER,
            ProviderKind::EnableBanking => &ENABLEBANKING,
            ProviderKind::Notifications => &NOTIFICATIONS,
        }
    }
}
