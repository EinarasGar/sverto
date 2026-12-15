#[derive(Debug, Clone, uniffi::Enum)]
pub enum ConnectionStatus {
    Online,
    DeviceOffline,
    ServerUnreachable,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ApiResponse {
    pub status: u16,
    pub body: String,
}

#[derive(Debug, Clone, serde::Deserialize, uniffi::Record)]
pub struct AuthMe {
    pub user_id: String,
    pub default_asset: Option<DefaultAsset>,
    pub onboarding_version: i32,
    #[serde(default)]
    pub ai_features_enabled: bool,
    pub role: String,
    pub user_metadata: Option<UserMetadata>,
}

#[derive(Debug, Clone, serde::Deserialize, uniffi::Record)]
pub struct DefaultAsset {
    pub id: i32,
    pub ticker: String,
}

#[derive(Debug, Clone, serde::Deserialize, uniffi::Record)]
pub struct UserMetadata {
    pub username: String,
    pub image_url: Option<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct TransactionListItem {
    pub id: String,
    pub date: i64,
    pub description: String,
    pub transaction_type: String,
    pub type_label: String,
    /// Primary amount line. For single-entry transactions this is the whole
    /// amount; for two-entry transactions (purchase/sale/trade) it is the
    /// outgoing leg, with the incoming leg in `secondary_amount_display`.
    pub amount_display: String,
    /// Incoming leg for two-entry transactions; `None` for single-entry.
    pub secondary_amount_display: Option<String>,
    pub account_name: String,
    /// Counterparty account for transfers between two accounts (cash/asset
    /// balance transfer); `None` when both legs share one account or there is
    /// only one entry.
    pub secondary_account_name: Option<String>,
    pub counterparty: Option<String>,
    pub asset_display: String,
    pub category_name: String,
    pub category_id: Option<i32>,
    /// Lucide icon name for the transaction's category, when it has one.
    /// Empty for asset/cash operations that carry no category.
    pub category_icon: String,
    pub visibility: TransactionVisibility,
    pub is_group: bool,
    pub group_size: u32,
    pub children: Vec<TransactionListItem>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct TransactionsPage {
    pub items: Vec<TransactionListItem>,
    pub has_more: bool,
    pub next_cursor: Option<String>,
    pub total_results: Option<i64>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct HoldingItem {
    pub asset_name: String,
    pub ticker: String,
    pub units: f64,
    pub value: f64,
    pub asset_type_id: i32,
    pub asset_id: i32,
    pub property: Option<HoldingProperty>,
    /// The part held in hidden accounts when the row also has a shown part; 0 otherwise.
    pub hidden_value: f64,
    /// Held only in hidden accounts: `value` and `units` are then the full amounts, not zero.
    pub hidden: bool,
}

/// `value` is the row's equity: `asset_value + loan_balance`, both at the user's share.
#[derive(Debug, Clone, uniffi::Record)]
pub struct HoldingProperty {
    pub property_id: String,
    pub kind: PropertyKind,
    pub asset_value: f64,
    pub loan_balance: f64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct LiabilityItem {
    pub account_id: String,
    pub account_name: String,
    pub account_type_id: i32,
    pub value: f64,
    pub hidden: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum PortfolioFilterGroupKind {
    Accounts,
    Properties,
    Liabilities,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PortfolioFilterGroup {
    pub kind: PortfolioFilterGroupKind,
    pub rows: Vec<PortfolioFilterRow>,
}

/// For a property, `account_id` is the property's own account; its loans hide with it.
/// `value` is `None` when something in the row has no rate to the base currency.
#[derive(Debug, Clone, uniffi::Record)]
pub struct PortfolioFilterRow {
    pub account_id: String,
    pub name: String,
    pub ownership_share: f64,
    pub value: Option<f64>,
    pub hidden: bool,
}

/// Across the portfolio it covers everything outside credit card, mortgage, loan and property
/// accounts; scoped to an account it covers that account alone, whatever its type. `units` and
/// the chart are in the currency itself; `value` and `rate` are in the user's base currency.
#[derive(Debug, Clone, uniffi::Record)]
pub struct CurrencyDetail {
    pub asset_id: i32,
    pub name: String,
    pub ticker: String,
    pub units: f64,
    pub value: Option<f64>,
    pub rate: Option<f64>,
    pub is_base_currency: bool,
    pub base_ticker: String,
    pub accounts: Vec<CurrencyAccount>,
    pub chart_data: Vec<ChartPeriodData>,
    pub recent_transactions: Vec<TransactionListItem>,
    pub has_more_transactions: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CurrencyAccount {
    pub account_id: String,
    pub account_name: String,
    pub account_type_id: i32,
    pub units: f64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountItem {
    pub id: String,
    pub name: String,
    pub suggested_currency: Option<AssetItem>,
    pub hidden: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountTypeItem {
    pub id: i32,
    pub name: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountListItem {
    pub id: String,
    pub name: String,
    pub account_type_id: i32,
    pub liquidity_type_id: i32,
    pub ownership_share: f64,
    pub balance: Option<f64>,
    pub unrealized_gain: Option<f64>,
    pub holdings_count: Option<u32>,
    pub suggested_currency: Option<AssetItem>,
    pub property: Option<PropertySummary>,
    pub linked_property_id: Option<String>,
    pub hidden: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum PropertyKind {
    RealEstate,
    Vehicle,
}

/// Figures are full amounts except `equity_share`, which applies each account's
/// ownership share. They stay `None` until balances load.
#[derive(Debug, Clone, uniffi::Record)]
pub struct PropertySummary {
    pub property_id: String,
    pub kind: PropertyKind,
    pub asset_id: i32,
    pub currency_asset_id: i32,
    pub loan_account_ids: Vec<String>,
    pub value: Option<f64>,
    pub loan_balance: Option<f64>,
    pub equity: Option<f64>,
    pub equity_share: Option<f64>,
    pub loan_to_value: Option<f64>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PropertyValueChart {
    pub line: Vec<ChartPoint>,
    pub valuations: Vec<ChartPoint>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PropertyDetail {
    pub account: AccountListItem,
    pub summary: PropertySummary,
    pub loans: Vec<AccountListItem>,
    pub base_ticker: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PropertyPurchaseInput {
    pub date: i64,
    pub price: f64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CreatePropertyInput {
    pub kind: PropertyKind,
    pub name: String,
    pub currency_asset_id: i32,
    pub ownership_share: f64,
    pub value: f64,
    pub purchase: Option<PropertyPurchaseInput>,
    pub loan_account_ids: Vec<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct UpdatePropertyInput {
    pub name: String,
    pub ownership_share: f64,
}

#[derive(Debug, Clone, uniffi::Record, serde::Serialize)]
pub struct AccountIdentifier {
    pub kind: String,
    pub value: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CreateAccountInput {
    pub name: String,
    pub account_type_id: i32,
    pub liquidity_type_id: i32,
    pub ownership_share: f64,
    pub identifiers: Vec<AccountIdentifier>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct UpdateAccountInput {
    pub name: String,
    pub account_type_id: i32,
    pub liquidity_type_id: i32,
    pub ownership_share: f64,
    pub identifiers: Vec<AccountIdentifier>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountEditModel {
    pub id: String,
    pub name: String,
    pub account_type_id: i32,
    pub liquidity_type_id: i32,
    pub ownership_share: f64,
    pub identifiers: Vec<AccountIdentifier>,
    pub belongs_to_property: bool,
    pub hidden: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountDeletionPreview {
    pub erased_transactions: u32,
    pub replaced_transactions: u32,
    pub repriced_transfers: u32,
    pub deletes_property: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetItem {
    pub id: i32,
    pub name: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub currency: Option<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetSummary {
    pub id: i32,
    pub name: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub currency: Option<String>,
    pub asset_type: String,
}
#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetSearchPage {
    pub items: Vec<AssetSummary>,
    pub total: i32,
}
#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetPairRef {
    pub asset_id: i32,
    pub ticker: String,
    pub name: String,
    pub converted: bool,
}
#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetDetail {
    pub ticker: String,
    pub exchange: Option<String>,
    pub name: String,
    pub asset_type: String,
    pub base_pair_id: Option<i32>,
    pub pairs: Vec<AssetPairRef>,
}
#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetPairDetail {
    pub main_ticker: String,
    pub main_name: String,
    pub ref_ticker: String,
    pub ref_name: String,
    pub latest_rate: Option<f64>,
    pub last_updated: Option<i64>,
    pub volume: Option<f64>,
    pub exchange: Option<String>,
}
#[derive(Debug, Clone, uniffi::Record)]
pub struct ConvertedPairRate {
    pub latest_rate: Option<f64>,
    pub last_updated: Option<i64>,
}
#[derive(Debug, Clone, uniffi::Record)]
pub struct AssetTypeOption {
    pub id: i32,
    pub name: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CategoryItem {
    pub id: i32,
    pub name: String,
    pub icon: String,
}

/// Flat Kotlin-friendly representation of an existing transaction, used to
/// pre-fill the edit form on the client side.
#[derive(Debug, Clone, uniffi::Record)]
pub struct EditableTransaction {
    pub type_key: String,
    pub date: i64,
    pub description: String,
    pub counterparty: String,
    pub category_id: Option<i32>,
    pub category_name: String,
    pub origin_asset_id: Option<i32>,
    pub origin_asset_display: String,
    pub primary_entry_id: Option<i32>,
    pub primary_account_id: String,
    pub primary_account_name: String,
    pub primary_asset_id: i32,
    pub primary_asset_display: String,
    pub primary_amount: f64,
    pub secondary_entry_id: Option<i32>,
    pub secondary_account_id: Option<String>,
    pub secondary_account_name: Option<String>,
    pub secondary_asset_id: Option<i32>,
    pub secondary_asset_display: Option<String>,
    pub secondary_amount: Option<f64>,
    pub fees: Vec<TransactionFee>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum TransactionFeeType {
    Transaction,
    Exchange,
    WithholdingTax,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct TransactionFee {
    pub entry_id: Option<i32>,
    pub account_id: String,
    pub asset_id: i32,
    pub amount: f64,
    pub fee_type: TransactionFeeType,
}

/// Flat Kotlin-friendly payload for creating an individual transaction.
/// The `type_key` matches the wire-format discriminator (e.g. "regular",
/// "asset_purchase", "cash_transfer_in"). Fields that don't apply to a given
/// type may be left as `None`.
#[derive(Debug, Clone, uniffi::Record)]
pub struct CreateTransactionInput {
    pub transaction_id: Option<String>,
    pub type_key: String,
    pub date: i64,
    pub primary_entry_id: Option<i32>,
    pub primary_account_id: String,
    pub primary_asset_id: i32,
    pub primary_amount: f64,
    pub secondary_entry_id: Option<i32>,
    pub secondary_account_id: Option<String>,
    pub secondary_asset_id: Option<i32>,
    pub secondary_amount: Option<f64>,
    pub origin_asset_id: Option<i32>,
    pub category_id: Option<i32>,
    pub description: Option<String>,
    pub counterparty: Option<String>,
    // The server replaces a transaction's fees with this list, so an edit has to send back the
    // fees it loaded.
    pub fees: Vec<TransactionFee>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CreateTransactionGroupInput {
    pub date: i64,
    pub description: String,
    pub category_id: i32,
    pub transactions: Vec<CreateTransactionInput>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct QuickUploadReceipt {
    pub date: i64,
    pub description: Option<String>,
    pub category_id: i32,
    pub lines: Vec<QuickUploadReceiptLine>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct QuickUploadReceiptLine {
    pub description: Option<String>,
    pub category_id: i32,
    pub amount: f64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PendingUpload {
    pub local_id: String,
    pub mime_type: String,
    pub status: String,
    pub server_upload_id: Option<String>,
    pub retry_count: u32,
    pub created_at: i64,
    pub error_message: Option<String>,
    pub thumbnail: Option<Vec<u8>>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct QuickUploadSummary {
    pub description: Option<String>,
    pub date: Option<String>,
    pub total: Option<f64>,
    pub ticker: Option<String>,
    pub line_count: u32,
    pub category: Option<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct UnifiedQuickUploadItem {
    pub id: String,
    pub status: String,
    pub proposal_type: Option<String>,
    pub summary: Option<QuickUploadSummary>,
    pub error_message: Option<String>,
    pub thumbnail: Option<Vec<u8>>,
    pub created_at: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct QuickUploadDetail {
    pub status: String,
    pub source_file_id: String,
    pub proposal_type: Option<String>,
    pub proposal_data: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    pub lookup_tables: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ChartPeriodData {
    pub period: String,
    pub points: Vec<ChartPoint>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ChartPoint {
    pub timestamp: i64,
    pub value: f64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PortfolioState {
    pub is_loading: bool,
    pub error: Option<String>,
    pub holdings: Vec<HoldingItem>,
    pub liabilities: Vec<LiabilityItem>,
    pub holdings_total: f64,
    pub liabilities_total: f64,
    pub chart_data: Vec<ChartPeriodData>,
    pub base_ticker: String,
    /// History for the current filter failed to load; `chart_data` is then empty.
    pub chart_unavailable: bool,
    pub filter_groups: Vec<PortfolioFilterGroup>,
    pub hidden_count: u32,
    /// The saved filter is non-empty, even when none of its ids is a current row.
    pub has_saved_filter: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct TransactionsState {
    pub is_loading: bool,
    pub is_loading_more: bool,
    pub error: Option<String>,
    pub items: Vec<TransactionListItem>,
    pub has_more: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct QuickUploadsState {
    pub items: Vec<UnifiedQuickUploadItem>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountsState {
    pub is_loading: bool,
    pub is_loading_balances: bool,
    pub error: Option<String>,
    pub accounts: Vec<AccountListItem>,
    pub total_net_worth: f64,
    pub base_ticker: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountHoldingItem {
    pub asset_id: i32,
    pub ticker: String,
    pub name: String,
    pub asset_type_id: i32,
    pub units: f64,
    pub value: f64,
    pub cost_basis: f64,
    pub unrealized_gains: f64,
    pub realized_gains: f64,
    pub total_fees: f64,
    pub current_price: f64,
}

/// A currency the account holds or has held, at the whole account's balance. `value` is in the
/// user's base currency.
#[derive(Debug, Clone, uniffi::Record)]
pub struct AccountCurrencyBalance {
    pub asset_id: i32,
    pub ticker: String,
    pub name: String,
    pub units: f64,
    pub value: Option<f64>,
}

#[derive(Debug, Clone, Default, uniffi::Record)]
pub struct AccountDetailState {
    pub is_loading: bool,
    pub error: Option<String>,
    pub account_id: String,
    pub account_name: String,
    pub account_type_id: i32,
    pub chart_data: Vec<ChartPeriodData>,
    pub holdings: Vec<AccountHoldingItem>,
    pub balances: Vec<AccountCurrencyBalance>,
    pub cash_balance: f64,
    pub total_value: f64,
    pub total_cost_basis: f64,
    pub unrealized_gains: f64,
    pub realized_gains: f64,
    pub total_fees: f64,
    pub recent_transactions: Vec<TransactionListItem>,
    pub base_ticker: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ScopedTransactionsState {
    pub is_loading: bool,
    pub is_loading_more: bool,
    pub error: Option<String>,
    pub items: Vec<TransactionListItem>,
    pub has_more: bool,
}

#[derive(Debug, Clone, PartialEq, uniffi::Enum)]
pub enum TransactionListScope {
    Account {
        account_id: String,
    },
    Asset {
        asset_id: i32,
        account_id: Option<String>,
    },
    /// The currency's transactions outside credit card, mortgage and loan accounts.
    Currency {
        asset_id: i32,
    },
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct LotItem {
    pub units_bought: f64,
    pub units_remaining: f64,
    pub units_sold: f64,
    pub buy_date: i64,
    pub buy_price_per_unit: f64,
    pub cost_basis: f64,
    pub realized_gains: f64,
    pub unrealized_gains: f64,
    pub gain_percent: f64,
    pub current_value: f64,
    pub account_id: String,
    pub account_name: String,
}

#[derive(Debug, Clone, Default, uniffi::Record)]
pub struct AssetDetailState {
    pub is_loading: bool,
    pub error: Option<String>,
    pub asset_id: i32,
    pub ticker: String,
    pub name: String,
    pub units: f64,
    pub value: f64,
    pub cost_basis: f64,
    pub unrealized_gains: f64,
    pub total_fees: f64,
    pub current_price: f64,
    pub chart_data: Vec<ChartPeriodData>,
    pub lots: Vec<LotItem>,
    pub base_ticker: String,
    pub price_ticker: String,
    pub price_currency_id: i32,
    pub supports_base_conversion: bool,
    pub base_chart_data: Vec<ChartPeriodData>,
}

#[derive(Debug, Clone, Default, uniffi::Record)]
pub struct AssetOverviewState {
    pub is_loading: bool,
    pub error: Option<String>,
    pub asset_id: i32,
    pub ticker: String,
    pub name: String,
    pub units: f64,
    pub value: f64,
    pub cost_basis: f64,
    pub unrealized_gains: f64,
    pub total_fees: f64,
    pub current_price: f64,
    pub lots: Vec<LotItem>,
    pub value_ticker: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ManagedCategory {
    pub id: i32,
    pub name: String,
    pub icon: String,
    pub category_type_id: i32,
    pub type_name: String,
    pub is_global: bool,
    pub is_system: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ManagedCategoryType {
    pub id: i32,
    pub name: String,
    pub is_global: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CategoriesState {
    pub is_loading: bool,
    pub error: Option<String>,
    pub categories: Vec<ManagedCategory>,
    pub types: Vec<ManagedCategoryType>,
}

// ── AI Chat ────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, uniffi::Record)]
pub struct ConversationItem {
    pub id: String,
    pub title: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ChatMessage {
    pub role: String,
    pub parts: Vec<MessagePart>,
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum MessagePart {
    Text {
        content: String,
    },
    Reasoning {
        content: String,
    },
    ToolCall {
        call_id: String,
        name: String,
        params: String,
        state: String,
        output: Option<String>,
    },
    File {
        file_id: String,
        media_type: String,
        url: String,
    },
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum ChatStreamEvent {
    TextDelta {
        delta: String,
    },
    ReasoningDelta {
        delta: String,
    },
    ToolCall {
        call_id: String,
        name: String,
        params: String,
    },
    ToolResult {
        name: String,
        output: String,
    },
    ToolApprovalRequired {
        call_id: String,
        name: String,
        params: String,
    },
    Error {
        message: String,
    },
    RateLimited {
        message: String,
        retry_after_seconds: Option<i64>,
    },
    AiFeaturesDisabled,
    Done,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct FileUploadResult {
    pub file_id: String,
}

// ── AI Usage ─────────────────────────────────────────────────────────────────

#[derive(Debug, Clone, uniffi::Record)]
pub struct AiUsageMetric {
    pub used: i64,
    pub limit: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AiUsageWindow {
    pub input: AiUsageMetric,
    pub output: AiUsageMetric,
    pub reset_at: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct AiUsage {
    pub hourly: AiUsageWindow,
    pub monthly: AiUsageWindow,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum CredentialMode {
    Stored,
    Transient,
    ClientSupplied,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum BindingWriteMode {
    Ghost,
    Trusted,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum BindingStatus {
    Active,
    Paused,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum TransactionVisibility {
    Default,
    Ghost,
    Hidden,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ConnectorConnection {
    pub id: String,
    pub provider_kind: String,
    pub credential_mode: CredentialMode,
    pub links_by_import: bool,
    pub provider_key_id: Option<String>,
    pub status: String,
    pub consent_expires_at: Option<i64>,
    pub created_at: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ConnectorBinding {
    pub id: String,
    pub connection_id: String,
    pub sverto_account_id: String,
    pub sverto_account_name: String,
    pub provider_account_id: String,
    pub write_mode: BindingWriteMode,
    pub status: String,
    pub synced_through: Option<i64>,
    pub last_sync_at: Option<i64>,
    pub last_sync_status: Option<String>,
    pub last_sync_error: Option<String>,
    pub import_session_id: Option<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ProviderAccount {
    pub provider_account_id: String,
    pub display_name: String,
    pub currency: Option<String>,
    pub account_type: Option<String>,
    pub account_number_last4: Option<String>,
    pub balance: Option<ProviderAccountBalance>,
    pub history: ProviderAccountHistory,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ProviderAccountHistory {
    NotFetched,
    Fetching,
    Fetched,
    Failed,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ProviderAccountBalance {
    pub amount: f64,
    pub currency: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ConnectorImportAccount {
    pub provider_account_id: String,
    pub sverto_account_id: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ConnectorImportFrom {
    All,
    AfterLastEntry,
    Date { date: i64 },
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ProviderAccountTransaction {
    pub date: i64,
    pub description: String,
    pub amount: f64,
    pub currency: String,
    pub asset_identifier: Option<String>,
    pub quantity: Option<f64>,
}

/// A bank (ASPSP) discoverable through a provider for a given country.
#[derive(Debug, Clone, serde::Deserialize, uniffi::Record)]
pub struct Aspsp {
    pub name: String,
    pub country: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CreateConnectionInput {
    pub provider_kind: String,
    pub credential_mode: CredentialMode,
    pub credential: Option<String>,
    pub provider_key_id: Option<String>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct OAuthSessionStart {
    pub session_id: String,
    pub auth_url: String,
    pub state: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct PendingOAuth {
    pub connection_id: String,
    pub session_id: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum OAuthCompletionStatus {
    Completed,
    Denied,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CompleteOAuthResult {
    pub status: OAuthCompletionStatus,
    pub connection: ConnectorConnection,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct SyncReport {
    pub new_transactions: i64,
    pub attached: i64,
    pub held: i64,
    pub unchanged: i64,
    pub amended: i64,
    pub conflicts: i64,
    pub unresolved: i64,
    pub duplicates: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct SyncOutcome {
    pub status: String,
    pub report: Option<SyncReport>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct HeldTransaction {
    pub id: String,
    pub provider_kind: String,
    pub date: i64,
    pub description: String,
    pub account_id: String,
    pub account_name: String,
    pub amount_display: String,
    pub candidates: Vec<TransactionCandidate>,
    pub awaiting_approval: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct TransactionCandidate {
    pub id: String,
    pub date: i64,
    pub description: Option<String>,
    pub account_name: String,
    pub amount_display: String,
    pub category_name: Option<String>,
    pub category_icon: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, uniffi::Enum)]
pub enum HeldTransactionDecision {
    Same { transaction_id: String },
    Different,
    Discard,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ExportFormat {
    Csv,
    Beancount,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct LedgerExport {
    pub id: String,
    pub format: ExportFormat,
    pub created_at: String,
    pub size_bytes: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ApiToken {
    pub id: String,
    pub name: String,
    pub created_at: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct CreatedApiToken {
    pub token: ApiToken,
    pub secret: String,
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum AuthMode {
    Clerk,
    Database,
    Noauth,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ServerInfo {
    pub auth_mode: AuthMode,
    pub version: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportSessionStatus {
    Collecting,
    Parsing,
    Reconciling,
    NeedsInput,
    ProposalReady,
    Completed,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportClassificationStatus {
    NotStarted,
    Waiting,
    Running,
    Classified,
    Failed,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportFileStatus {
    Pending,
    Processing,
    Parsed,
    Failed,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportDateOrder {
    DayFirst,
    MonthFirst,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportSessionSummary {
    pub id: String,
    pub title: String,
    pub status: ImportSessionStatus,
    pub classification_status: ImportClassificationStatus,
    pub created_at: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportSessionDetail {
    pub summary: ImportSessionSummary,
    pub classification_error: Option<String>,
    pub sources: Vec<ImportSource>,
    pub asks: Vec<ImportAsk>,
    pub counts: ImportCounts,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportSource {
    pub id: String,
    pub recorded_transactions: i64,
    pub kind: ImportSourceKind,
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum ImportSourceKind {
    File {
        file: ImportFile,
    },
    BankAccount {
        binding_id: String,
        provider_kind: String,
        display_name: Option<String>,
        currency: Option<String>,
        account_number_last4: Option<String>,
    },
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportFile {
    pub file_id: String,
    pub name: String,
    pub status: ImportFileStatus,
    pub error: Option<String>,
    pub paused_until: Option<i64>,
    pub date_order: Option<ImportDateOrder>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportCounts {
    pub pending: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportAccountCandidate {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportAssetCandidate {
    pub id: i32,
    pub ticker: String,
    pub exchange: Option<String>,
    pub currency: Option<String>,
    pub name: String,
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum ImportAsk {
    AccountMapping {
        ask_key: String,
        source_id: String,
        raw_account: String,
        candidates: Vec<ImportAccountCandidate>,
        can_exclude: bool,
        answer_covers_all_sources: bool,
    },
    AssetMapping {
        ask_key: String,
        raw: String,
        candidates: Vec<ImportAssetCandidate>,
        can_exclude: bool,
    },
    NoCheckpoint {
        ask_key: String,
        account_id: String,
        account_name: String,
        asset_id: i32,
        ticker: String,
        as_of_date: i64,
    },
}

#[derive(Debug, Clone, uniffi::Enum)]
pub enum ImportAnswer {
    AccountMap { account_id: String },
    AccountExclude,
    AssetMap { asset_id: i32 },
    AssetExclude,
    EnterBalance { quantity: String },
    DeleteUnlisted,
    KeepUnlisted,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportRowKind {
    Movement,
    StartingBalance,
    JoinedTransfer,
    Adjustment,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportRowVerb {
    Add,
    Amend,
    Delete,
    Skip,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportAmendRefusal {
    TargetGone,
    NotOneEntry,
    Unreadable,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum ImportItemVerb {
    Auto,
    Skip,
    Add,
    Apart,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportItems {
    pub ready: bool,
    pub fingerprint: Option<String>,
    pub rows: Vec<ImportStagedRow>,
    pub balance_checks: Option<ImportBalanceChecks>,
    pub unstageable: Vec<ImportUnstageable>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportStagedRow {
    pub id: String,
    pub kind: ImportRowKind,
    pub verb: ImportRowVerb,
    pub verb_locked: bool,
    pub ask_key: Option<String>,
    pub amend_refusal: Option<ImportAmendRefusal>,
    pub type_key: String,
    pub type_label: String,
    pub date: i64,
    pub description: String,
    pub counterparty: Option<String>,
    pub account_id: String,
    pub asset_id: i32,
    pub account_name: String,
    pub amount_display: String,
    pub secondary_amount_display: Option<String>,
    pub category_name: Option<String>,
    pub category_icon: Option<String>,
    pub near_miss: Vec<ImportCandidate>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportCandidate {
    pub id: String,
    pub in_ledger: bool,
    pub amend: bool,
    pub leaves_movement_unrecorded: bool,
    pub date: i64,
    pub description: Option<String>,
    pub account_name: Option<String>,
    pub amount_display: String,
    pub parts: Vec<ImportCandidatePart>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportCandidatePart {
    pub date: i64,
    pub description: Option<String>,
    pub amount_display: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportBalanceChecks {
    pub checks: Vec<ImportBalanceCheck>,
    pub unchecked: u32,
    pub entered: Vec<ImportEnteredBalance>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportBalanceCheck {
    pub account_id: String,
    pub asset_id: i32,
    pub account_name: String,
    pub ticker: String,
    pub first_date: i64,
    pub last_date: i64,
    pub balances_checked: u32,
    pub starting_off_by: f64,
    pub starting_off_by_display: String,
    pub final_off_by: f64,
    pub final_off_by_display: String,
    pub changes: Vec<ImportBalanceChange>,
    pub unlisted: Vec<ImportUnlistedMovement>,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportBalanceChange {
    pub after: i64,
    pub through: i64,
    pub change_display: String,
    pub explained: bool,
    pub awaits_answer: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportUnlistedMovement {
    pub transaction_id: String,
    pub date: i64,
    pub amount_display: String,
    pub description: Option<String>,
    pub may_book_later: bool,
    pub explains_difference: bool,
    pub ask_key: Option<String>,
    pub deleting: bool,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportEnteredBalance {
    pub ask_key: String,
    pub account_id: String,
    pub asset_id: i32,
    pub date: i64,
    pub quantity_display: String,
    pub as_of_date: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportUnstageable {
    pub date: i64,
    pub description: Option<String>,
    pub reason: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct ImportPendingRow {
    pub account_ref: String,
    pub date: i64,
    pub description: Option<String>,
    pub amounts_display: String,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct NotificationCaptureInput {
    pub id: String,
    pub app_id: String,
    pub app_name: String,
    pub key: String,
    pub posted_at: i64,
    pub title: String,
    pub text: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum NotificationCaptureState {
    Unread,
    Read,
    Done,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum NotificationCaptureOutcome {
    Created,
    Attached,
    Held,
    AwaitingApproval,
    AlreadySeen,
    Ignored,
    Unrouted,
    Rejected,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct NotificationCapture {
    pub id: String,
    pub app_id: String,
    pub app_name: String,
    pub posted_at: i64,
    pub title: Option<String>,
    pub text: Option<String>,
    pub state: NotificationCaptureState,
    pub outcome: Option<NotificationCaptureOutcome>,
    pub transaction_id: Option<String>,
    pub account_id: Option<String>,
    pub amount: Option<f64>,
    pub currency: Option<String>,
    pub description: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, uniffi::Enum)]
pub enum OnDeviceNotificationReading {
    Payment {
        account_id: Option<String>,
        amount: String,
        currency: String,
        description: String,
        category_id: Option<i32>,
    },
    NotAPayment,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum NotificationUploadResult {
    NothingToSend,
    Uploaded { ledger_changed: bool },
    NotSignedIn,
    AiFeaturesDisabled,
    RetryLater,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum NotificationWriteMode {
    Trusted,
    Ghost,
    Ask,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, uniffi::Enum)]
pub enum NotificationReadingMode {
    Off,
    Server,
    OnDevice,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct WatchedNotificationApp {
    pub app_id: String,
    pub app_name: String,
    pub added_at: i64,
}

#[derive(Debug, Clone, uniffi::Record)]
pub struct NotificationCaptureSettings {
    pub enabled: bool,
    pub reading_mode: NotificationReadingMode,
    pub watched_apps: Vec<WatchedNotificationApp>,
}
