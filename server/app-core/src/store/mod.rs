pub mod account_detail;
pub mod accounts;
pub mod ai_chat;
pub mod ai_features;
pub mod ai_usage;
pub mod api_tokens;
pub mod asset_detail;
pub mod asset_overview;
pub mod assets;
pub mod categories;
pub mod connector_local;
pub mod connectors;
pub mod currency_detail;
pub mod exports;
pub mod files;
pub mod imports;
pub mod infra;
pub mod notification_captures;
pub mod onboarding;
pub mod portfolio;
pub mod properties;
pub mod quick_uploads;
pub mod scoped_transactions;
pub mod sse;
pub mod transactions;

use std::sync::{Arc, Mutex};

use self::infra::SharedInfra;
use crate::api::quick_upload;
use crate::error::ApiError;
use crate::models::{
    AuthMe, AuthMode, ConnectionStatus, CreateAccountInput, QuickUploadDetail, ServerInfo,
    TransactionListScope, UpdateAccountInput,
};

/// Chart period ranges and their display labels.
/// Shared between account_detail and asset_detail modules.
pub(crate) const CHART_RANGES: &[&str] = &["1d", "1w", "1m", "3m", "6m", "1y", "all"];
pub(crate) const CHART_LABELS: &[&str] = &["1D", "1W", "1M", "3M", "6M", "1Y", "ALL"];

pub(crate) fn user_id(infra: &SharedInfra) -> Result<String, ApiError> {
    infra.user_id().ok_or_else(|| ApiError::Parse {
        reason: "no user_id".into(),
    })
}

pub(crate) fn ok_or_err(status: u16, body: &str) -> Result<(), ApiError> {
    if status >= 400 {
        return Err(crate::error::server_error(status, body));
    }
    Ok(())
}

fn compute_connection_status_from(infra: &SharedInfra) -> ConnectionStatus {
    use std::sync::atomic::Ordering;
    if !infra.connectivity.load(Ordering::Relaxed) {
        ConnectionStatus::DeviceOffline
    } else if infra.is_offline.load(Ordering::Relaxed) {
        ConnectionStatus::ServerUnreachable
    } else {
        ConnectionStatus::Online
    }
}

fn should_resume_connectivity_work(was_connected: bool, connected: bool) -> bool {
    !was_connected && connected
}

#[uniffi::export(callback_interface)]
#[async_trait::async_trait]
pub trait AuthProvider: Send + Sync {
    async fn get_token(&self) -> Option<String>;
    fn get_user_id(&self) -> Option<String>;
}

#[uniffi::export(callback_interface)]
pub trait ConnectionObserver: Send + Sync {
    fn on_connection_status_changed(&self, status: ConnectionStatus);
}

#[uniffi::export(callback_interface)]
pub trait CredentialStore: Send + Sync {
    fn load_refresh_token(&self) -> Option<String>;
    fn save_refresh_token(&self, token: String);
    fn clear_refresh_token(&self);
}

#[uniffi::export(callback_interface)]
pub trait AuthObserver: Send + Sync {
    fn on_session_expired(&self);
}

#[derive(uniffi::Object)]
pub struct AppStore {
    infra: Arc<SharedInfra>,
    auth_provider: Arc<dyn AuthProvider>,
    credential_store: Arc<dyn CredentialStore>,
    connection_observer: Arc<Mutex<Option<Box<dyn ConnectionObserver>>>>,
    auth_observer: Arc<Mutex<Option<Box<dyn AuthObserver>>>>,
    portfolio: Mutex<portfolio::PortfolioModule>,
    accounts: Mutex<accounts::AccountsModule>,
    categories: Mutex<categories::CategoriesModule>,
    account_detail: Mutex<account_detail::AccountDetailModule>,
    scoped_transactions: Mutex<scoped_transactions::ScopedTransactionsModule>,
    asset_detail: Mutex<asset_detail::AssetDetailModule>,
    asset_overview: Mutex<asset_overview::AssetOverviewModule>,
    transactions: Mutex<transactions::TransactionsModule>,
    quick_uploads: Arc<Mutex<quick_uploads::QuickUploadsModule>>,
    ai_chat: Arc<Mutex<ai_chat::AiChatModule>>,
}

#[uniffi::export(async_runtime = "tokio")]
impl AppStore {
    #[uniffi::constructor]
    pub fn new(
        base_url: String,
        cache_ttl_secs: u64,
        db_path: String,
        auth_provider: Box<dyn AuthProvider>,
        credential_store: Box<dyn CredentialStore>,
    ) -> Self {
        #[cfg(target_os = "android")]
        {
            use tracing_subscriber::prelude::*;
            if let Ok(layer) = tracing_android::layer("sverto-core") {
                let _ = tracing_subscriber::registry().with(layer).try_init();
            }
        }
        #[cfg(target_os = "ios")]
        {
            use tracing_subscriber::prelude::*;
            let layer = tracing_oslog::OsLogger::new("com.sverto.app", "sverto-core");
            let _ = tracing_subscriber::registry().with(layer).try_init();
        }

        tracing::info!("AppStore::new base_url={} db_path={}", base_url, db_path);

        let auth_provider: Arc<dyn AuthProvider> = Arc::from(auth_provider);
        let credential_store: Arc<dyn CredentialStore> = Arc::from(credential_store);

        let normalised = crate::store::infra::normalise_url(&base_url);

        {
            let conn = rusqlite::Connection::open(&db_path)
                .expect("failed to open db for quick_upload init");
            quick_upload::init_table(&conn, &normalised);
        }

        let infra = Arc::new(SharedInfra::new(
            normalised,
            cache_ttl_secs,
            db_path,
            Arc::clone(&auth_provider),
            Arc::clone(&credential_store),
        ));

        let connection_observer: Arc<Mutex<Option<Box<dyn ConnectionObserver>>>> =
            Arc::new(Mutex::new(None));
        let auth_observer: Arc<Mutex<Option<Box<dyn AuthObserver>>>> = Arc::new(Mutex::new(None));

        {
            let obs = Arc::clone(&connection_observer);
            let infra_ref = Arc::clone(&infra);
            infra.set_on_offline_changed(std::sync::Arc::new(move || {
                let status = compute_connection_status_from(&infra_ref);
                if let Some(observer) = obs.lock().unwrap().as_ref() {
                    observer.on_connection_status_changed(status);
                }
            }));
        }

        {
            let obs = Arc::clone(&auth_observer);
            infra.set_on_auth_expired(std::sync::Arc::new(move || {
                if let Some(observer) = obs.lock().unwrap().as_ref() {
                    observer.on_session_expired();
                }
            }));
        }

        Self {
            infra,
            auth_provider,
            credential_store,
            connection_observer,
            auth_observer,
            portfolio: Mutex::new(portfolio::PortfolioModule::new()),
            accounts: Mutex::new(accounts::AccountsModule::new()),
            categories: Mutex::new(categories::CategoriesModule::new()),
            account_detail: Mutex::new(account_detail::AccountDetailModule::new()),
            scoped_transactions: Mutex::new(scoped_transactions::ScopedTransactionsModule::new()),
            asset_detail: Mutex::new(asset_detail::AssetDetailModule::new()),
            asset_overview: Mutex::new(asset_overview::AssetOverviewModule::new()),
            transactions: Mutex::new(transactions::TransactionsModule::new()),
            quick_uploads: Arc::new(Mutex::new(quick_uploads::QuickUploadsModule::new())),
            ai_chat: Arc::new(Mutex::new(ai_chat::AiChatModule::new())),
        }
    }

    pub fn set_connectivity(&self, connected: bool) {
        let was_connected = self
            .infra
            .connectivity
            .swap(connected, std::sync::atomic::Ordering::Relaxed);
        if connected {
            self.infra.set_is_offline(false);
        }
        self.notify_connection_status();
        if should_resume_connectivity_work(was_connected, connected) {
            if let Ok(handle) = tokio::runtime::Handle::try_current() {
                let infra = Arc::clone(&self.infra);
                let module = Arc::clone(&self.quick_uploads);
                handle.spawn(async move {
                    let token = infra.get_auth_token().await;
                    quick_uploads::flush_and_subscribe(&infra, &module, token.as_deref()).await;
                });
            }
        }
    }

    pub fn observe_connection(&self, observer: Box<dyn ConnectionObserver>) {
        let status = self.compute_connection_status();
        observer.on_connection_status_changed(status);
        *self.connection_observer.lock().unwrap() = Some(observer);
    }

    pub fn unobserve_connection(&self) {
        *self.connection_observer.lock().unwrap() = None;
    }
    pub fn get_onboarding_version(&self) -> i32 {
        self.infra.onboarding_version().unwrap_or(0)
    }

    pub fn get_ai_features_enabled(&self) -> bool {
        self.infra.ai_features_enabled().unwrap_or(false)
    }
    pub fn get_default_asset_id(&self) -> Option<i32> {
        self.infra.default_asset_id()
    }

    pub fn get_default_asset_ticker(&self) -> Option<String> {
        self.infra.default_asset_ticker()
    }

    pub async fn on_sign_in(&self) {
        let token = self.get_auth_token().await;
        let auth_me = self
            .infra
            .get("/api/auth/me", token.as_deref())
            .await
            .ok()
            .and_then(|response| serde_json::from_str::<AuthMe>(&response.body).ok());

        if let Some(auth_me) = auth_me {
            self.infra.apply_auth_me(&auth_me);
        } else if self.infra.user_id().is_none() {
            *self.infra.user_id.lock().unwrap() = self.auth_provider.get_user_id();
        }

        tracing::info!(
            "AppStore::on_sign_in user_id={:?} default_asset_id={:?} default_asset_ticker={:?} onboarding_version={:?}",
            self.infra.user_id(),
            self.infra.default_asset_id(),
            self.infra.default_asset_ticker(),
            self.infra.onboarding_version()
        );
    }

    pub fn on_sign_out(&self) {
        tracing::info!("AppStore::on_sign_out");
        *self.infra.user_id.lock().unwrap() = None;
        self.infra.clear_memory_cache();
        self.portfolio.lock().unwrap().clear_state();
        self.accounts.lock().unwrap().clear_state();
        self.categories.lock().unwrap().clear_state();
        self.asset_overview.lock().unwrap().clear_state();
        self.account_detail.lock().unwrap().clear_state();
        self.scoped_transactions.lock().unwrap().clear_state();
        self.asset_detail.lock().unwrap().clear_state();
        self.transactions.lock().unwrap().clear_state();
        self.quick_uploads.lock().unwrap().clear_state();
        self.ai_chat.lock().unwrap().clear_state();
    }

    // ── Portfolio ────────────────────────────────────────────────────────

    pub fn observe_portfolio(&self, observer: Box<dyn portfolio::PortfolioObserver>) {
        self.portfolio.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_portfolio(&self) {
        self.portfolio.lock().unwrap().clear_observer();
    }

    pub async fn load_portfolio(&self) {
        let token = self.get_auth_token().await;
        portfolio::load_portfolio(&self.infra, &self.portfolio, token.as_deref()).await;
    }

    pub async fn refresh_portfolio(&self) {
        let token = self.get_auth_token().await;
        portfolio::refresh_portfolio(&self.infra, &self.portfolio, token.as_deref()).await;
    }

    /// A property is hidden by its own account id. Each toggle changes the saved set under the
    /// lock before the first await, so none is lost.
    pub async fn set_portfolio_accounts_hidden(&self, account_ids: Vec<String>, hidden: bool) {
        portfolio::set_accounts_hidden(&self.infra, &self.portfolio, &account_ids, hidden);
        let token = self.get_auth_token().await;
        portfolio::load_chart(&self.infra, &self.portfolio, token.as_deref()).await;
    }

    pub async fn reset_portfolio_filter(&self) {
        portfolio::reset_hidden_accounts(&self.infra, &self.portfolio);
        let token = self.get_auth_token().await;
        portfolio::load_chart(&self.infra, &self.portfolio, token.as_deref()).await;
    }

    // ── Accounts ─────────────────────────────────────────────────────────

    pub fn observe_accounts(&self, observer: Box<dyn accounts::AccountsObserver>) {
        self.accounts.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_accounts(&self) {
        self.accounts.lock().unwrap().clear_observer();
    }

    pub async fn load_accounts(&self) {
        let token = self.get_auth_token().await;
        accounts::load_accounts(&self.infra, &self.accounts, token.as_deref()).await;
    }

    pub async fn refresh_accounts(&self) {
        let token = self.get_auth_token().await;
        accounts::refresh_accounts(&self.infra, &self.accounts, token.as_deref()).await;
    }

    // ── Categories ───────────────────────────────────────────────────

    pub fn observe_categories(&self, observer: Box<dyn categories::CategoriesObserver>) {
        self.categories.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_categories(&self) {
        self.categories.lock().unwrap().clear_observer();
    }

    pub async fn load_categories(&self) {
        let token = self.get_auth_token().await;
        categories::load_categories(&self.infra, &self.categories, token.as_deref()).await;
    }

    pub async fn refresh_categories(&self) {
        let token = self.get_auth_token().await;
        categories::refresh_categories(&self.infra, &self.categories, token.as_deref()).await;
    }

    pub async fn create_category(
        &self,
        name: String,
        icon: String,
        type_id: i32,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        categories::create_category(
            &self.infra,
            &self.categories,
            name,
            icon,
            type_id,
            token.as_deref(),
        )
        .await
    }

    pub async fn update_category(
        &self,
        id: i32,
        name: String,
        icon: String,
        type_id: i32,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        categories::update_category(
            &self.infra,
            &self.categories,
            id,
            name,
            icon,
            type_id,
            token.as_deref(),
        )
        .await
    }

    pub async fn delete_category(&self, id: i32) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        categories::delete_category(&self.infra, &self.categories, id, token.as_deref()).await
    }

    pub async fn create_category_type(&self, name: String) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        categories::create_category_type(&self.infra, &self.categories, name, token.as_deref())
            .await
    }

    pub async fn update_category_type(&self, id: i32, name: String) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        categories::update_category_type(&self.infra, &self.categories, id, name, token.as_deref())
            .await
    }

    pub async fn delete_category_type(&self, id: i32) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        categories::delete_category_type(&self.infra, &self.categories, id, token.as_deref()).await
    }

    pub async fn update_base_asset(&self, asset_id: i32, ticker: String) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        assets::update_base_asset(&self.infra, asset_id, ticker, token.as_deref()).await?;
        self.refresh_portfolio().await;
        self.refresh_accounts().await;
        Ok(())
    }

    pub async fn set_onboarding_version(&self, version: i32) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        onboarding::set_onboarding_version(&self.infra, version, token.as_deref()).await
    }

    pub async fn set_ai_features_enabled(&self, enabled: bool) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        ai_features::set_ai_features_enabled(&self.infra, enabled, token.as_deref()).await
    }

    pub async fn delete_user(&self) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        assets::delete_user(&self.infra, token.as_deref()).await
    }

    pub async fn create_account(
        &self,
        input: CreateAccountInput,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::create_account(&self.infra, &self.accounts, input, token.as_deref()).await?;
        portfolio::refresh_portfolio(&self.infra, &self.portfolio, token.as_deref()).await;
        Ok(())
    }

    pub async fn get_account_types(
        &self,
    ) -> Result<Vec<crate::models::AccountTypeItem>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::get_account_types(&self.infra, token.as_deref()).await
    }

    pub async fn update_account(
        &self,
        account_id: String,
        input: UpdateAccountInput,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::update_account(
            &self.infra,
            &self.accounts,
            &account_id,
            input,
            token.as_deref(),
        )
        .await
    }

    pub async fn delete_account(&self, account_id: String) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::delete_account(
            &self.infra,
            &self.accounts,
            &self.transactions,
            &account_id,
            token.as_deref(),
        )
        .await?;
        portfolio::refresh_portfolio(&self.infra, &self.portfolio, token.as_deref()).await;
        Ok(())
    }

    pub async fn set_account_hidden(
        &self,
        account_id: String,
        hidden: bool,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::set_account_hidden(
            &self.infra,
            &self.accounts,
            &account_id,
            hidden,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_account_deletion_preview(
        &self,
        account_id: String,
    ) -> Result<crate::models::AccountDeletionPreview, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::get_account_deletion_preview(&self.infra, &account_id, token.as_deref()).await
    }

    pub async fn get_account(
        &self,
        account_id: String,
    ) -> Result<crate::models::AccountEditModel, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        accounts::get_account(&self.infra, &account_id, token.as_deref()).await
    }

    // ── Currency page ────────────────────────────────────────────────

    pub async fn get_currency_detail(
        &self,
        asset_id: i32,
        account_id: Option<String>,
        refresh: bool,
    ) -> Result<crate::models::CurrencyDetail, ApiError> {
        let token = self.get_auth_token().await;
        currency_detail::get_currency_detail(
            &self.infra,
            asset_id,
            account_id.as_deref(),
            refresh,
            token.as_deref(),
        )
        .await
    }

    // ── Properties ───────────────────────────────────────────────────

    pub async fn create_property(
        &self,
        input: crate::models::CreatePropertyInput,
    ) -> Result<String, ApiError> {
        let token = self.get_auth_token().await;
        properties::create_property(&self.infra, &self.accounts, input, token.as_deref()).await
    }

    pub async fn get_property_detail(
        &self,
        property_id: String,
    ) -> Result<crate::models::PropertyDetail, ApiError> {
        let token = self.get_auth_token().await;
        properties::get_property_detail(&self.infra, &property_id, token.as_deref()).await
    }

    pub async fn refresh_property(&self, asset_id: i32) {
        let token = self.get_auth_token().await;
        properties::refresh_property(&self.infra, &self.accounts, asset_id, token.as_deref()).await;
    }

    pub async fn get_property_value_chart(
        &self,
        asset_id: i32,
        currency_asset_id: i32,
        current_value: Option<f64>,
    ) -> Result<crate::models::PropertyValueChart, ApiError> {
        let token = self.get_auth_token().await;
        properties::get_property_value_chart(
            &self.infra,
            asset_id,
            currency_asset_id,
            current_value,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_loan_candidates(
        &self,
    ) -> Result<Vec<crate::models::AccountListItem>, ApiError> {
        let token = self.get_auth_token().await;
        properties::get_loan_candidates(&self.infra, token.as_deref()).await
    }

    pub async fn update_property(
        &self,
        property_id: String,
        input: crate::models::UpdatePropertyInput,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::update_property(
            &self.infra,
            &self.accounts,
            &property_id,
            input,
            token.as_deref(),
        )
        .await
    }

    pub async fn link_property_loan(
        &self,
        property_id: String,
        account_id: String,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::link_property_loan(
            &self.infra,
            &self.accounts,
            &property_id,
            &account_id,
            token.as_deref(),
        )
        .await?;
        self.refresh_portfolio().await;
        Ok(())
    }

    pub async fn unlink_property_loan(
        &self,
        property_id: String,
        account_id: String,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::unlink_property_loan(
            &self.infra,
            &self.accounts,
            &property_id,
            &account_id,
            token.as_deref(),
        )
        .await?;
        self.refresh_portfolio().await;
        Ok(())
    }

    pub async fn add_property_valuation(
        &self,
        asset_id: i32,
        currency_asset_id: i32,
        date: i64,
        value: f64,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::add_property_valuation(
            &self.infra,
            &self.accounts,
            asset_id,
            currency_asset_id,
            date,
            value,
            token.as_deref(),
        )
        .await
    }

    pub async fn edit_property_valuation(
        &self,
        asset_id: i32,
        currency_asset_id: i32,
        old_date: i64,
        new_date: i64,
        value: f64,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::edit_property_valuation(
            &self.infra,
            &self.accounts,
            asset_id,
            currency_asset_id,
            old_date,
            new_date,
            value,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_property_purchase_date(
        &self,
        account_id: String,
        asset_id: i32,
    ) -> Result<i64, ApiError> {
        let token = self.get_auth_token().await;
        properties::get_property_purchase_date(&self.infra, &account_id, asset_id, token.as_deref())
            .await
    }

    pub async fn set_property_purchase_date(
        &self,
        account_id: String,
        asset_id: i32,
        currency_asset_id: i32,
        date: i64,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::set_property_purchase_date(
            &self.infra,
            &self.accounts,
            &self.transactions,
            &account_id,
            asset_id,
            currency_asset_id,
            date,
            token.as_deref(),
        )
        .await
    }

    pub async fn delete_property_valuation(
        &self,
        asset_id: i32,
        currency_asset_id: i32,
        date: i64,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        properties::delete_property_valuation(
            &self.infra,
            &self.accounts,
            asset_id,
            currency_asset_id,
            date,
            token.as_deref(),
        )
        .await
    }

    // ── Account Detail ───────────────────────────────────────────────

    pub fn observe_account_detail(&self, observer: Box<dyn account_detail::AccountDetailObserver>) {
        self.account_detail.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_account_detail(&self) {
        self.account_detail.lock().unwrap().clear_observer();
    }

    pub async fn load_account_detail(
        &self,
        account_id: String,
        account_name: String,
        account_type_id: i32,
    ) {
        let token = self.get_auth_token().await;
        account_detail::load_account_detail(
            &self.infra,
            &self.account_detail,
            &account_id,
            &account_name,
            account_type_id,
            token.as_deref(),
        )
        .await;
    }

    pub async fn refresh_account_detail(&self) {
        let token = self.get_auth_token().await;
        account_detail::refresh_account_detail(&self.infra, &self.account_detail, token.as_deref())
            .await;
    }

    // ── Scoped Transactions ──────────────────────────────────────────

    pub fn observe_scoped_transactions(
        &self,
        observer: Box<dyn scoped_transactions::ScopedTransactionsObserver>,
    ) {
        self.scoped_transactions
            .lock()
            .unwrap()
            .set_observer(observer);
    }

    pub fn unobserve_scoped_transactions(&self) {
        self.scoped_transactions.lock().unwrap().clear_observer();
    }

    pub async fn load_scoped_transactions(&self, scope: TransactionListScope) {
        let token = self.get_auth_token().await;
        scoped_transactions::load_scoped_transactions(
            &self.infra,
            &self.scoped_transactions,
            scope,
            token.as_deref(),
        )
        .await;
    }

    pub async fn load_more_scoped_transactions(&self) {
        let token = self.get_auth_token().await;
        scoped_transactions::load_more_scoped_transactions(
            &self.infra,
            &self.scoped_transactions,
            token.as_deref(),
        )
        .await;
    }

    pub async fn refresh_scoped_transactions(&self) {
        let token = self.get_auth_token().await;
        scoped_transactions::refresh_scoped_transactions(
            &self.infra,
            &self.scoped_transactions,
            token.as_deref(),
        )
        .await;
    }

    // ── Asset Detail ─────────────────────────────────────────────────

    pub fn observe_asset_detail(&self, observer: Box<dyn asset_detail::AssetDetailObserver>) {
        self.asset_detail.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_asset_detail(&self) {
        self.asset_detail.lock().unwrap().clear_observer();
    }

    pub async fn load_asset_detail(&self, account_id: String, asset_id: i32) {
        let token = self.get_auth_token().await;
        asset_detail::load_asset_detail(
            &self.infra,
            &self.asset_detail,
            &account_id,
            asset_id,
            token.as_deref(),
        )
        .await;
    }

    pub async fn refresh_asset_detail(&self) {
        let token = self.get_auth_token().await;
        asset_detail::refresh_asset_detail(&self.infra, &self.asset_detail, token.as_deref()).await;
    }

    pub async fn load_asset_detail_base_chart(&self) {
        let token = self.get_auth_token().await;
        asset_detail::load_asset_detail_base_chart(
            &self.infra,
            &self.asset_detail,
            token.as_deref(),
        )
        .await;
    }
    // ── Asset Overview ────────────────────────────────────────────────

    pub fn observe_asset_overview(&self, observer: Box<dyn asset_overview::AssetOverviewObserver>) {
        self.asset_overview.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_asset_overview(&self) {
        self.asset_overview.lock().unwrap().clear_observer();
    }

    pub async fn load_asset_overview(&self, asset_id: i32) {
        let token = self.get_auth_token().await;
        asset_overview::load_asset_overview(
            &self.infra,
            &self.asset_overview,
            asset_id,
            token.as_deref(),
        )
        .await;
    }

    pub async fn refresh_asset_overview(&self) {
        let token = self.get_auth_token().await;
        asset_overview::refresh_asset_overview(&self.infra, &self.asset_overview, token.as_deref())
            .await;
    }

    // ── Transactions (observer-based) ────────────────────────────────────

    pub fn observe_transactions(&self, observer: Box<dyn transactions::TransactionsObserver>) {
        self.transactions.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_transactions(&self) {
        self.transactions.lock().unwrap().clear_observer();
    }

    pub async fn load_transactions(&self) {
        let token = self.get_auth_token().await;
        transactions::load_transactions(&self.infra, &self.transactions, token.as_deref()).await;
    }

    pub async fn load_more_transactions(&self) {
        let token = self.get_auth_token().await;
        transactions::load_more_transactions(&self.infra, &self.transactions, token.as_deref())
            .await;
    }

    pub async fn refresh_transactions(&self) {
        let token = self.get_auth_token().await;
        transactions::refresh_transactions(&self.infra, &self.transactions, token.as_deref()).await;
    }

    pub async fn delete_transaction(&self, tx_id: String) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::delete_transaction(&self.infra, &self.transactions, &tx_id, token.as_deref())
            .await
    }

    pub async fn delete_transaction_group(
        &self,
        group_id: String,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::delete_transaction_group(
            &self.infra,
            &self.transactions,
            &group_id,
            token.as_deref(),
        )
        .await
    }

    pub async fn delete_transactions(
        &self,
        transaction_ids: Vec<String>,
        group_ids: Vec<String>,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::delete_transactions(
            &self.infra,
            &self.transactions,
            transaction_ids,
            group_ids,
            token.as_deref(),
        )
        .await
    }

    // ── Transactions (direct return) ─────────────────────────────────────

    pub async fn get_editable_transaction(
        &self,
        tx_id: String,
    ) -> Result<crate::models::EditableTransaction, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::get_editable_transaction(&self.infra, &tx_id, token.as_deref()).await
    }

    pub async fn create_individual_transaction(
        &self,
        input: crate::models::CreateTransactionInput,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::create_individual_transaction(
            &self.infra,
            &self.transactions,
            input,
            token.as_deref(),
        )
        .await
    }

    pub async fn update_individual_transaction(
        &self,
        tx_id: String,
        input: crate::models::CreateTransactionInput,
    ) -> Result<crate::models::TransactionListItem, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::update_individual_transaction(
            &self.infra,
            &self.transactions,
            &tx_id,
            input,
            token.as_deref(),
        )
        .await
    }

    pub async fn create_transaction_group(
        &self,
        input: crate::models::CreateTransactionGroupInput,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::create_transaction_group(
            &self.infra,
            &self.transactions,
            input,
            token.as_deref(),
        )
        .await
    }

    pub async fn group_individual_transactions(
        &self,
        input: crate::models::CreateTransactionGroupInput,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::group_individual_transactions(
            &self.infra,
            &self.transactions,
            input,
            token.as_deref(),
        )
        .await
    }

    pub async fn update_transaction_group(
        &self,
        group_id: String,
        input: crate::models::CreateTransactionGroupInput,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::update_transaction_group(
            &self.infra,
            &self.transactions,
            &group_id,
            input,
            token.as_deref(),
        )
        .await
    }

    // ── Search (direct return) ───────────────────────────────────────────

    pub async fn search_transactions(
        &self,
        query: String,
        cursor: Option<String>,
    ) -> Result<crate::models::TransactionsPage, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::search_transactions(&self.infra, &query, cursor.as_deref(), token.as_deref())
            .await
    }

    pub async fn search_counterparties(
        &self,
        query: String,
    ) -> Result<Vec<String>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::search_counterparties(&self.infra, &query, token.as_deref()).await
    }

    // ── Assets (direct return) ───────────────────────────────────────────
    pub async fn search_global_assets(
        &self,
        query: String,
        start: i32,
        count: i32,
    ) -> Result<crate::models::AssetSearchPage, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::search_global_assets(&self.infra, &query, start, count, token.as_deref()).await
    }
    pub async fn get_asset_detail(
        &self,
        asset_id: i32,
        user_asset: bool,
    ) -> Result<crate::models::AssetDetail, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_asset_detail(&self.infra, asset_id, user_asset, token.as_deref()).await
    }
    pub async fn get_asset_pair(
        &self,
        asset_id: i32,
        reference_id: i32,
        user_asset: bool,
    ) -> Result<crate::models::AssetPairDetail, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_asset_pair(
            &self.infra,
            asset_id,
            reference_id,
            user_asset,
            token.as_deref(),
        )
        .await
    }
    pub async fn get_asset_pair_rates(
        &self,
        asset_id: i32,
        reference_id: i32,
        range: String,
        user_asset: bool,
    ) -> Result<Vec<crate::models::ChartPoint>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_asset_pair_rates(
            &self.infra,
            asset_id,
            reference_id,
            &range,
            user_asset,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_asset_pair_converted(
        &self,
        asset_id: i32,
        reference_id: i32,
        user_asset: bool,
    ) -> Result<crate::models::ConvertedPairRate, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_asset_pair_converted(
            &self.infra,
            asset_id,
            reference_id,
            user_asset,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_asset_pair_converted_rates(
        &self,
        asset_id: i32,
        reference_id: i32,
        range: String,
        user_asset: bool,
    ) -> Result<Vec<crate::models::ChartPoint>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_asset_pair_converted_rates(
            &self.infra,
            asset_id,
            reference_id,
            &range,
            user_asset,
            token.as_deref(),
        )
        .await
    }
    pub async fn get_holding_value_history(
        &self,
        asset_id: i32,
        account_id: Option<String>,
        currency_id: i32,
        range: String,
    ) -> Result<Vec<crate::models::ChartPoint>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_holding_history(
            &self.infra,
            asset_id,
            account_id.as_deref(),
            currency_id,
            &range,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_holding_units_history(
        &self,
        asset_id: i32,
        account_id: Option<String>,
        range: String,
    ) -> Result<Vec<crate::models::ChartPoint>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_holding_history(
            &self.infra,
            asset_id,
            account_id.as_deref(),
            asset_id,
            &range,
            token.as_deref(),
        )
        .await
    }
    pub async fn get_asset_types(
        &self,
    ) -> Result<Vec<crate::models::AssetTypeOption>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_asset_types(&self.infra, token.as_deref()).await
    }
    pub async fn get_user_assets(
        &self,
    ) -> Result<Vec<crate::models::AssetSummary>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::get_user_assets(&self.infra, token.as_deref()).await
    }
    pub async fn create_user_asset(
        &self,
        name: String,
        ticker: String,
        asset_type: i32,
        base_asset_id: i32,
    ) -> Result<i32, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::create_user_asset(
            &self.infra,
            name,
            ticker,
            asset_type,
            base_asset_id,
            token.as_deref(),
        )
        .await
    }
    pub async fn add_user_asset_pair(
        &self,
        asset_id: i32,
        reference_id: i32,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::add_user_asset_pair(&self.infra, asset_id, reference_id, token.as_deref()).await
    }
    pub async fn add_user_asset_rate(
        &self,
        asset_id: i32,
        reference_id: i32,
        date: i64,
        rate: f64,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::add_user_asset_rate(
            &self.infra,
            asset_id,
            reference_id,
            date,
            rate,
            token.as_deref(),
        )
        .await
    }
    pub async fn delete_user_asset(&self, asset_id: i32) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        assets::delete_user_asset(&self.infra, asset_id, token.as_deref()).await
    }
    pub async fn search_assets(
        &self,
        query: String,
    ) -> Result<Vec<crate::models::AssetItem>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::search_assets(&self.infra, &query, token.as_deref()).await
    }

    pub async fn get_all_currencies(&self) -> Result<Vec<crate::models::AssetItem>, ApiError> {
        let token = self.get_auth_token().await;
        transactions::get_all_currencies(&self.infra, token.as_deref()).await
    }

    pub async fn get_all_categories(
        &self,
    ) -> Result<Vec<crate::models::CategoryItem>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::get_all_categories(&self.infra, token.as_deref()).await
    }

    pub async fn get_accounts_list(
        &self,
    ) -> Result<Vec<crate::models::AccountItem>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::get_accounts_list(&self.infra, token.as_deref()).await
    }

    // ── Quick Uploads ────────────────────────────────────────────────────

    pub fn observe_quick_uploads(&self, observer: Box<dyn quick_uploads::QuickUploadsObserver>) {
        self.quick_uploads.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_quick_uploads(&self) {
        self.quick_uploads.lock().unwrap().clear_observer();
    }

    pub fn queue_quick_upload(&self, data: Vec<u8>, thumbnail: Vec<u8>, mime_type: String) {
        quick_uploads::queue_quick_upload(
            &self.infra,
            &self.quick_uploads,
            data,
            thumbnail,
            mime_type,
        );
    }

    pub async fn dismiss_quick_upload(&self, id: String) {
        let token = self.get_auth_token().await;
        quick_uploads::dismiss_quick_upload(
            &self.infra,
            &self.quick_uploads,
            &id,
            token.as_deref(),
        )
        .await;
    }

    pub async fn retry_quick_upload(&self, id: String) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        quick_uploads::retry_quick_upload(&self.infra, &self.quick_uploads, &id, token.as_deref())
            .await
    }

    pub async fn complete_quick_upload(&self, upload_id: String, accepted: bool) {
        let token = self.get_auth_token().await;
        quick_uploads::complete_quick_upload(
            &self.infra,
            &self.quick_uploads,
            &upload_id,
            accepted,
            token.as_deref(),
        )
        .await;
    }

    pub async fn get_quick_upload_detail(
        &self,
        upload_id: String,
    ) -> Result<QuickUploadDetail, ApiError> {
        let token = self.get_auth_token().await;
        quick_uploads::get_quick_upload_detail(&self.infra, &upload_id, token.as_deref()).await
    }

    pub async fn get_quick_upload_matches(
        &self,
        upload_id: String,
    ) -> Result<Vec<crate::models::TransactionCandidate>, ApiError> {
        let token = self.get_auth_token().await;
        quick_uploads::get_quick_upload_matches(&self.infra, &upload_id, token.as_deref()).await
    }

    pub async fn merge_quick_upload(
        &self,
        upload_id: String,
        transaction_id: String,
        receipt: crate::models::QuickUploadReceipt,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        quick_uploads::merge_quick_upload(
            &self.infra,
            &self.quick_uploads,
            &self.transactions,
            &upload_id,
            &transaction_id,
            receipt,
            token.as_deref(),
        )
        .await
    }

    pub async fn send_quick_upload_correction(
        &self,
        upload_id: String,
        message: String,
    ) -> Result<QuickUploadDetail, ApiError> {
        let token = self.get_auth_token().await;
        quick_uploads::send_quick_upload_correction(
            &self.infra,
            &self.quick_uploads,
            &upload_id,
            &message,
            token.as_deref(),
        )
        .await
    }

    pub async fn refresh_quick_uploads(&self) {
        let token = self.get_auth_token().await;
        quick_uploads::flush_and_subscribe(&self.infra, &self.quick_uploads, token.as_deref())
            .await;
    }

    pub fn get_cached_me(&self) -> Option<AuthMe> {
        let url = format!("{}/api/auth/me", self.infra.base_url());
        let body = self.infra.persistent_cache.get(&url)?;
        serde_json::from_str(&body).ok()
    }

    pub fn restore_cached_me(&self) -> Option<AuthMe> {
        let auth_me = self.get_cached_me()?;
        self.infra.apply_auth_me(&auth_me);
        Some(auth_me)
    }

    // ── AI Usage ──────────────────────────────────────────────────────────

    pub async fn get_ai_usage(&self) -> Result<crate::models::AiUsage, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        ai_usage::load_ai_usage(&self.infra, token.as_deref()).await
    }

    // ── Ledger Exports ────────────────────────────────────────────────────

    pub async fn create_export(
        &self,
        format: crate::models::ExportFormat,
    ) -> Result<crate::models::LedgerExport, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        let result = exports::create_export(&self.infra, format, token.as_deref()).await;
        if result.is_ok() {
            if let Some(user_id) = self.infra.user_id() {
                self.infra
                    .evict_memory_cache_prefix(&format!("/api/users/{user_id}/exports"));
            }
        }
        result
    }

    pub async fn list_exports(
        &self,
    ) -> Result<Vec<crate::models::LedgerExport>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        exports::list_exports(&self.infra, token.as_deref()).await
    }

    pub async fn get_export_download_url(
        &self,
        file_id: String,
    ) -> Result<String, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        exports::export_download_url(&self.infra, &file_id, token.as_deref()).await
    }

    // ── API Tokens ────────────────────────────────────────────────────────

    pub async fn create_api_token(
        &self,
        name: String,
    ) -> Result<crate::models::CreatedApiToken, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        let result = api_tokens::create_api_token(&self.infra, &name, token.as_deref()).await;
        if result.is_ok() {
            self.infra
                .evict_memory_cache_prefix(&api_tokens::api_tokens_path(&self.infra)?);
        }
        result
    }

    pub async fn list_api_tokens(
        &self,
    ) -> Result<Vec<crate::models::ApiToken>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        api_tokens::list_api_tokens(&self.infra, token.as_deref()).await
    }

    pub async fn delete_api_token(&self, token_id: String) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        let result = api_tokens::delete_api_token(&self.infra, &token_id, token.as_deref()).await;
        if result.is_ok() {
            self.infra
                .evict_memory_cache_prefix(&api_tokens::api_tokens_path(&self.infra)?);
        }
        result
    }

    // ── AI Chat ───────────────────────────────────────────────────────────

    pub fn observe_ai_chat(&self, observer: Box<dyn ai_chat::AiChatObserver>) {
        self.ai_chat.lock().unwrap().set_observer(observer);
    }

    pub fn unobserve_ai_chat(&self) {
        self.ai_chat.lock().unwrap().clear_observer();
    }

    pub async fn load_conversations(&self) {
        let token = self.get_auth_token().await;
        ai_chat::load_conversations(&self.infra, &self.ai_chat, token.as_deref()).await;
    }

    pub async fn create_conversation(&self) -> Result<String, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        ai_chat::create_conversation(&self.infra, &self.ai_chat, token.as_deref()).await
    }

    pub async fn delete_conversation(&self, id: String) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        ai_chat::delete_conversation(&self.infra, &self.ai_chat, &id, token.as_deref()).await
    }

    pub async fn load_messages(&self, conversation_id: String) {
        let token = self.get_auth_token().await;
        ai_chat::load_messages(
            &self.infra,
            &self.ai_chat,
            &conversation_id,
            token.as_deref(),
        )
        .await;
    }

    pub async fn upload_chat_file(
        &self,
        image_data: Vec<u8>,
        mime_type: String,
        file_name: String,
    ) -> Result<String, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        files::upload_file(
            &self.infra,
            &image_data,
            &mime_type,
            &file_name,
            token.as_deref(),
        )
        .await
    }

    pub async fn send_message(&self, conversation_id: String, text: String, file_ids: Vec<String>) {
        let token = self.get_auth_token().await;
        ai_chat::send_message(
            &self.infra,
            &self.ai_chat,
            &conversation_id,
            &text,
            &file_ids,
            token.as_deref(),
        )
        .await;
    }

    pub async fn approve_tool(&self, conversation_id: String, call_id: String, approved: bool) {
        let token = self.get_auth_token().await;
        ai_chat::approve_tool(
            &self.infra,
            &self.ai_chat,
            &conversation_id,
            &call_id,
            approved,
            token.as_deref(),
        )
        .await;
    }

    pub fn cancel_stream(&self) {
        ai_chat::cancel_stream(&self.ai_chat);
    }

    pub async fn list_import_sessions(
        &self,
    ) -> Result<Vec<crate::models::ImportSessionSummary>, ApiError> {
        let token = self.get_auth_token().await;
        imports::list_sessions(&self.infra, token.as_deref()).await
    }

    pub async fn create_import_session(&self) -> Result<String, ApiError> {
        let token = self.get_auth_token().await;
        imports::create_session(&self.infra, token.as_deref()).await
    }

    pub async fn create_connector_import(
        &self,
        connection_id: String,
        accounts: Vec<crate::models::ConnectorImportAccount>,
        import_from: crate::models::ConnectorImportFrom,
    ) -> Result<String, ApiError> {
        let token = self.get_auth_token().await;
        imports::create_connector_import(
            &self.infra,
            &connection_id,
            accounts,
            import_from,
            token.as_deref(),
        )
        .await
    }

    pub async fn get_import_session(
        &self,
        session_id: String,
    ) -> Result<crate::models::ImportSessionDetail, ApiError> {
        let token = self.get_auth_token().await;
        imports::get_session(&self.infra, &session_id, token.as_deref()).await
    }

    pub async fn delete_import_session(&self, session_id: String) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::delete_session(&self.infra, &session_id, token.as_deref()).await
    }

    pub async fn upload_import_file(
        &self,
        data: Vec<u8>,
        mime_type: String,
        file_name: String,
    ) -> Result<String, ApiError> {
        let token = self.get_auth_token().await;
        files::upload_file(&self.infra, &data, &mime_type, &file_name, token.as_deref()).await
    }

    pub async fn attach_import_files(
        &self,
        session_id: String,
        file_ids: Vec<String>,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::attach_files(&self.infra, &session_id, &file_ids, token.as_deref()).await
    }

    pub async fn detach_import_file(
        &self,
        session_id: String,
        file_id: String,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::detach_file(&self.infra, &session_id, &file_id, token.as_deref()).await
    }

    pub async fn retry_import_file(
        &self,
        session_id: String,
        file_id: String,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::retry_file(&self.infra, &session_id, &file_id, token.as_deref()).await
    }

    pub async fn set_import_file_date_order(
        &self,
        session_id: String,
        file_id: String,
        date_order: crate::models::ImportDateOrder,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::set_file_date_order(
            &self.infra,
            &session_id,
            &file_id,
            date_order,
            token.as_deref(),
        )
        .await
    }

    pub async fn retry_import_classification(&self, session_id: String) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::retry_classification(&self.infra, &session_id, token.as_deref()).await
    }

    pub async fn answer_import_ask(
        &self,
        session_id: String,
        ask_key: String,
        answer: crate::models::ImportAnswer,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::answer_ask(&self.infra, &session_id, &ask_key, answer, token.as_deref()).await
    }

    pub async fn list_import_items(
        &self,
        session_id: String,
    ) -> Result<crate::models::ImportItems, ApiError> {
        let token = self.get_auth_token().await;
        imports::list_items(&self.infra, &session_id, token.as_deref()).await
    }

    pub async fn list_import_pending(
        &self,
        session_id: String,
    ) -> Result<Vec<crate::models::ImportPendingRow>, ApiError> {
        let token = self.get_auth_token().await;
        imports::list_pending(&self.infra, &session_id, token.as_deref()).await
    }

    pub async fn set_import_items_verb(
        &self,
        session_id: String,
        item_ids: Vec<String>,
        verb: crate::models::ImportItemVerb,
        candidate_id: Option<String>,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::set_items_verb(
            &self.infra,
            &session_id,
            &item_ids,
            verb,
            candidate_id,
            token.as_deref(),
        )
        .await
    }

    pub async fn apply_import_session(
        &self,
        session_id: String,
        fingerprint: String,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        imports::apply_session(&self.infra, &session_id, &fingerprint, token.as_deref()).await
    }

    pub async fn list_connector_connections(
        &self,
    ) -> Result<Vec<crate::models::ConnectorConnection>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::list_connections(&self.infra, token.as_deref()).await
    }

    pub async fn list_connector_aspsps(
        &self,
        provider_kind: String,
        country: String,
    ) -> Result<Vec<crate::models::Aspsp>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::list_aspsps(&self.infra, &provider_kind, &country, token.as_deref()).await
    }

    pub async fn create_connector_connection(
        &self,
        input: crate::models::CreateConnectionInput,
    ) -> Result<String, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::create_connection(&self.infra, input, token.as_deref()).await
    }

    pub async fn revoke_connector_connection(
        &self,
        connection_id: String,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::revoke_connection(&self.infra, &connection_id, token.as_deref()).await
    }

    pub async fn create_connector_oauth_session(
        &self,
        connection_id: String,
        bank_name: Option<String>,
        bank_country: Option<String>,
    ) -> Result<crate::models::OAuthSessionStart, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::create_oauth_session(
            &self.infra,
            &connection_id,
            bank_name,
            bank_country,
            token.as_deref(),
        )
        .await
    }

    pub async fn complete_connector_oauth_session(
        &self,
        state: String,
        code: Option<String>,
        error: Option<String>,
    ) -> Result<crate::models::CompleteOAuthResult, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::complete_oauth_session(&self.infra, &state, code, error, token.as_deref()).await
    }

    pub fn get_pending_connector_oauth(&self) -> Option<crate::models::PendingOAuth> {
        connector_local::get_pending_oauth(&self.infra)
    }

    pub async fn list_connector_provider_accounts(
        &self,
        connection_id: String,
    ) -> Result<Vec<crate::models::ProviderAccount>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::list_provider_accounts(&self.infra, &connection_id, token.as_deref()).await
    }

    pub async fn list_connector_provider_account_transactions(
        &self,
        connection_id: String,
        provider_account_id: String,
    ) -> Result<Vec<crate::models::ProviderAccountTransaction>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::list_provider_account_transactions(
            &self.infra,
            &connection_id,
            &provider_account_id,
            token.as_deref(),
        )
        .await
    }

    pub async fn list_connector_bindings(
        &self,
    ) -> Result<Vec<crate::models::ConnectorBinding>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::list_bindings(&self.infra, token.as_deref()).await
    }

    pub async fn create_connector_binding(
        &self,
        connection_id: String,
        sverto_account_id: String,
        provider_account_id: Option<String>,
        import_from: crate::models::ConnectorImportFrom,
    ) -> Result<String, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::create_binding(
            &self.infra,
            &connection_id,
            &sverto_account_id,
            provider_account_id,
            import_from,
            token.as_deref(),
        )
        .await
    }

    pub async fn update_connector_binding(
        &self,
        binding_id: String,
        write_mode: crate::models::BindingWriteMode,
        status: crate::models::BindingStatus,
    ) -> Result<crate::models::ConnectorBinding, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::update_binding(
            &self.infra,
            &binding_id,
            write_mode,
            status,
            token.as_deref(),
        )
        .await
    }

    pub async fn delete_connector_binding(
        &self,
        binding_id: String,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::delete_binding(&self.infra, &binding_id, token.as_deref()).await
    }

    pub async fn sync_connector_binding(
        &self,
        binding_id: String,
        connection_id: String,
        credential_mode: crate::models::CredentialMode,
    ) -> Result<crate::models::SyncOutcome, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::sync_binding(
            &self.infra,
            &binding_id,
            &connection_id,
            credential_mode,
            token.as_deref(),
        )
        .await
    }

    pub async fn list_held_transactions(
        &self,
    ) -> Result<Vec<crate::models::HeldTransaction>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::list_held_transactions(&self.infra, token.as_deref()).await
    }

    pub async fn decide_held_transaction(
        &self,
        held_transaction_id: String,
        decision: crate::models::HeldTransactionDecision,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        connectors::decide_held_transaction(
            &self.infra,
            &held_transaction_id,
            decision,
            token.as_deref(),
        )
        .await
    }

    // ── Payment notifications ─────────────────────────────────────────────

    pub fn has_user(&self) -> bool {
        self.infra.user_id().is_some()
    }

    pub fn capture_notification(&self, input: crate::models::NotificationCaptureInput) -> bool {
        notification_captures::logged(
            notification_captures::capture(&self.infra.db_path, input),
            false,
        )
    }

    pub fn notification_removed(&self, key: String) {
        notification_captures::logged(
            notification_captures::notification_removed(&self.infra.db_path, &key),
            (),
        );
    }

    pub fn retain_active_notification_keys(&self, keys: Vec<String>) {
        notification_captures::logged(
            notification_captures::retain_active_keys(&self.infra.db_path, keys),
            (),
        );
    }

    pub fn prune_notification_captures(&self) {
        notification_captures::logged(notification_captures::prune(&self.infra.db_path), ());
    }

    pub fn pending_notification_captures(&self) -> Vec<crate::models::NotificationCapture> {
        notification_captures::logged(
            notification_captures::pending(&self.infra.db_path),
            Vec::new(),
        )
    }

    pub fn recent_notification_captures(&self) -> Vec<crate::models::NotificationCapture> {
        notification_captures::logged(
            notification_captures::recent(&self.infra.db_path),
            Vec::new(),
        )
    }

    pub fn unrouted_notification_captures(&self) -> Vec<crate::models::NotificationCapture> {
        notification_captures::logged(
            notification_captures::unrouted(&self.infra.db_path),
            Vec::new(),
        )
    }

    pub fn record_on_device_notification_reading(
        &self,
        capture: crate::models::NotificationCapture,
        reading: crate::models::OnDeviceNotificationReading,
    ) {
        notification_captures::logged(
            notification_captures::record_on_device_reading(&self.infra.db_path, &capture, reading),
            (),
        );
    }

    pub fn assign_notification_capture_account(&self, id: String, account_id: String) -> bool {
        notification_captures::logged(
            notification_captures::assign_account(&self.infra.db_path, &id, &account_id),
            false,
        )
    }

    pub async fn upload_notification_captures(&self) -> crate::models::NotificationUploadResult {
        let token = self.get_auth_token().await;
        notification_captures::upload(&self.infra, token.as_deref()).await
    }

    pub fn get_notification_capture_settings(&self) -> crate::models::NotificationCaptureSettings {
        notification_captures::logged(
            notification_captures::settings(&self.infra.db_path),
            crate::models::NotificationCaptureSettings {
                enabled: false,
                reading_mode: crate::models::NotificationReadingMode::Server,
                watched_apps: Vec::new(),
            },
        )
    }

    pub fn set_notification_capture_enabled(&self, enabled: bool) {
        notification_captures::logged(
            notification_captures::set_enabled(&self.infra.db_path, enabled, self.infra.user_id()),
            (),
        );
    }

    pub fn set_notification_reading_mode(&self, mode: crate::models::NotificationReadingMode) {
        notification_captures::logged(
            notification_captures::set_reading_mode(&self.infra.db_path, mode),
            (),
        );
    }

    pub fn watch_notification_app(&self, app_id: String, app_name: String) {
        notification_captures::logged(
            notification_captures::watch_app(&self.infra.db_path, &app_id, &app_name),
            (),
        );
    }

    pub fn unwatch_notification_app(&self, app_id: String) {
        notification_captures::logged(
            notification_captures::unwatch_app(&self.infra.db_path, &app_id),
            (),
        );
    }

    pub async fn get_notification_write_mode(
        &self,
    ) -> Result<Option<crate::models::NotificationWriteMode>, ApiError> {
        let token = self.get_auth_token().await;
        notification_captures::write_mode(&self.infra, token.as_deref()).await
    }

    pub async fn set_notification_write_mode(
        &self,
        mode: crate::models::NotificationWriteMode,
    ) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        notification_captures::set_write_mode(&self.infra, mode, token.as_deref()).await
    }

    pub async fn disconnect_notification_capture(&self) -> Result<(), ApiError> {
        let token = self.get_auth_token().await;
        notification_captures::disconnect(&self.infra, token.as_deref()).await
    }

    pub fn save_connector_credential(&self, connection_id: String, secret: String) {
        connector_local::save_credential(&self.infra, &connection_id, &secret);
    }

    pub fn has_connector_credential(&self, connection_id: String) -> bool {
        connector_local::has_credential(&self.infra, &connection_id)
    }

    pub async fn list_sverto_accounts(
        &self,
    ) -> Result<Vec<crate::models::AccountListItem>, crate::error::ApiError> {
        let token = self.get_auth_token().await;
        let uid = self
            .infra
            .user_id()
            .ok_or_else(|| crate::error::ApiError::Parse {
                reason: "no user_id".into(),
            })?;
        let resp = self
            .infra
            .get(&format!("/api/users/{uid}/accounts"), token.as_deref())
            .await?;
        if resp.status >= 400 {
            return Err(crate::error::server_error(resp.status, &resp.body));
        }
        crate::api::accounts::extract_accounts(&resp.body)
            .map_err(|e| crate::error::ApiError::Parse { reason: e })
    }

    pub async fn set_transactions_visibility(
        &self,
        transaction_ids: Vec<String>,
        visibility: crate::models::TransactionVisibility,
    ) -> Result<(), crate::error::ApiError> {
        let token = self.get_auth_token().await;
        transactions::set_transactions_visibility(
            &self.infra,
            &transaction_ids,
            visibility,
            token.as_deref(),
        )
        .await
    }

    // ── Server selection & auth ───────────────────────────────────────────

    pub async fn connect_server(&self, url: String) -> Result<ServerInfo, ApiError> {
        let normalised = crate::store::infra::normalise_url(&url);
        let server_info = self.probe_server(normalised.clone()).await?;
        self.resume_server(normalised, server_info.auth_mode.clone())
            .await;
        Ok(server_info)
    }

    pub async fn probe_server(&self, url: String) -> Result<ServerInfo, ApiError> {
        let normalised = crate::store::infra::normalise_url(&url);
        let config_url = format!("{}/api/config", normalised);
        let resp =
            self.infra
                .http
                .get(&config_url)
                .send()
                .await
                .map_err(|e| ApiError::Network {
                    reason: e.to_string(),
                })?;

        let status = resp.status().as_u16();
        let text = resp.text().await.map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;

        if status >= 400 {
            return Err(ApiError::Server {
                reason: format!("HTTP {status}"),
                status,
            });
        }

        let v: serde_json::Value = serde_json::from_str(&text).map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;

        let mode_str = v["auth_provider"].as_str().ok_or_else(|| ApiError::Parse {
            reason: "missing auth_provider".into(),
        })?;

        let auth_mode = match mode_str {
            "clerk" => AuthMode::Clerk,
            "database" => AuthMode::Database,
            "noauth" => AuthMode::Noauth,
            other => {
                return Err(ApiError::Parse {
                    reason: format!("unknown auth_provider: {other}"),
                })
            }
        };

        let version = v["version"].as_str().unwrap_or("").to_string();

        Ok(ServerInfo { auth_mode, version })
    }

    pub async fn resume_server(&self, url: String, auth_mode: AuthMode) {
        let normalised = crate::store::infra::normalise_url(&url);
        self.infra.set_base_url(normalised.clone());
        self.infra.set_auth_mode(auth_mode.clone());
        self.on_sign_out();

        {
            let conn = rusqlite::Connection::open(&self.infra.db_path)
                .expect("failed to open db for reset_uploading");
            quick_upload::reset_uploading(&conn, &normalised);
        }

        self.restore_session();
    }

    pub fn has_session(&self) -> bool {
        match self.infra.auth_mode.lock().unwrap().clone() {
            AuthMode::Database => self.infra.database_session_is_some(),
            AuthMode::Clerk | AuthMode::Noauth => true,
        }
    }

    pub async fn sign_in_with_password(
        &self,
        username: String,
        password: String,
    ) -> Result<(), ApiError> {
        let body = serde_json::json!({ "username": username, "password": password });
        let url = format!("{}/api/auth", self.infra.base_url());
        let resp = self
            .infra
            .http
            .post(&url)
            .header("Content-Type", "application/json")
            .header("X-Sverto-Client", "native")
            .body(body.to_string())
            .send()
            .await
            .map_err(|e| ApiError::Network {
                reason: e.to_string(),
            })?;

        let status = resp.status().as_u16();
        let text = resp.text().await.map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;

        if status >= 400 {
            return Err(crate::error::server_error(status, &text));
        }

        let v: serde_json::Value = serde_json::from_str(&text).map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;

        let token = v["token"]
            .as_str()
            .ok_or_else(|| ApiError::Parse {
                reason: "missing token".into(),
            })?
            .to_string();

        let refresh_token = v["refresh_token"].as_str().map(|s| s.to_string());

        if let Some(rt) = refresh_token {
            self.infra
                .set_database_session(rt.clone(), Some(token.clone()));
            self.credential_store.save_refresh_token(rt);
        }

        self.on_sign_in().await;
        Ok(())
    }

    pub async fn sign_up_with_password(
        &self,
        username: String,
        password: String,
    ) -> Result<(), ApiError> {
        let body = serde_json::json!({ "username": username, "password": password });
        let url = format!("{}/api/users", self.infra.base_url());
        let resp = self
            .infra
            .http
            .post(&url)
            .header("Content-Type", "application/json")
            .body(body.to_string())
            .send()
            .await
            .map_err(|e| ApiError::Network {
                reason: e.to_string(),
            })?;

        let status = resp.status().as_u16();
        let text = resp.text().await.map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;

        if status >= 400 {
            return Err(crate::error::server_error(status, &text));
        }

        self.sign_in_with_password(username, password).await
    }

    pub async fn sign_out(&self) {
        let mode = self.infra.auth_mode.lock().unwrap().clone();
        match mode {
            AuthMode::Database => {
                let refresh_token = self.infra.database_session_refresh_token();
                if let Some(rt) = refresh_token {
                    let url = format!("{}/api/auth/logout", self.infra.base_url());
                    let body = serde_json::json!({ "refresh_token": rt });
                    let _ = self
                        .infra
                        .http
                        .post(&url)
                        .header("Content-Type", "application/json")
                        .header("X-Sverto-Client", "native")
                        .body(body.to_string())
                        .send()
                        .await;
                }
                self.infra.clear_database_session();
                self.credential_store.clear_refresh_token();
            }
            AuthMode::Clerk | AuthMode::Noauth => {}
        }
        self.infra.clear_all_cache();
        portfolio::clear_hidden_accounts(&self.infra);
        notification_captures::logged(notification_captures::clear(&self.infra.db_path), ());
        self.on_sign_out();
    }

    pub fn observe_auth(&self, observer: Box<dyn AuthObserver>) {
        *self.auth_observer.lock().unwrap() = Some(observer);
    }

    pub fn unobserve_auth(&self) {
        *self.auth_observer.lock().unwrap() = None;
    }

    fn restore_session(&self) {
        match self.infra.auth_mode.lock().unwrap().clone() {
            AuthMode::Database => {
                if let Some(rt) = self.credential_store.load_refresh_token() {
                    self.infra.set_database_session(rt, None);
                }
            }
            AuthMode::Clerk | AuthMode::Noauth => {}
        }
    }
}

impl AppStore {
    pub(crate) async fn get_auth_token(&self) -> Option<String> {
        self.infra.get_auth_token().await
    }

    pub(crate) fn notify_connection_status(&self) {
        let status = self.compute_connection_status();
        if let Some(observer) = self.connection_observer.lock().unwrap().as_ref() {
            observer.on_connection_status_changed(status);
        }
    }

    fn compute_connection_status(&self) -> ConnectionStatus {
        compute_connection_status_from(&self.infra)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct NoAuthProvider;

    #[async_trait::async_trait]
    impl AuthProvider for NoAuthProvider {
        async fn get_token(&self) -> Option<String> {
            None
        }

        fn get_user_id(&self) -> Option<String> {
            None
        }
    }

    struct EmptyCredentialStore;

    impl CredentialStore for EmptyCredentialStore {
        fn load_refresh_token(&self) -> Option<String> {
            None
        }

        fn save_refresh_token(&self, _token: String) {}

        fn clear_refresh_token(&self) {}
    }

    #[tokio::test]
    async fn sign_out_forgets_the_previous_users_cached_identity_and_data() {
        let _ = rustls::crypto::ring::default_provider().install_default();
        let db_path = std::env::temp_dir()
            .join(format!("sverto-sign-out-{}.db", uuid::Uuid::new_v4()))
            .to_string_lossy()
            .into_owned();
        let store = AppStore::new(
            "https://example.com".to_string(),
            60,
            db_path.clone(),
            Box::new(NoAuthProvider),
            Box::new(EmptyCredentialStore),
        );
        store.infra.persistent_cache.put(
            "https://example.com/api/auth/me",
            r#"{"user_id":"deleted-user","default_asset":null,"onboarding_version":1,"role":"user","user_metadata":null}"#,
        );
        store.infra.persistent_cache.put(
            "https://example.com/api/users/deleted-user/portfolio/holdings",
            "[]",
        );

        store.sign_out().await;

        assert!(store.restore_cached_me().is_none());
        assert!(store
            .infra
            .persistent_cache
            .get("https://example.com/api/users/deleted-user/portfolio/holdings")
            .is_none());

        drop(store);
        let _ = std::fs::remove_file(db_path);
    }

    #[test]
    fn connectivity_work_only_resumes_after_reconnection() {
        assert!(!should_resume_connectivity_work(true, true));
        assert!(!should_resume_connectivity_work(true, false));
        assert!(!should_resume_connectivity_work(false, false));
        assert!(should_resume_connectivity_work(false, true));
    }
}
