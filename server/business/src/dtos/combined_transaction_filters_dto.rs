use dal::enums::transaction_types::DatabaseTransactionTypes;
use time::OffsetDateTime;
use uuid::Uuid;

#[derive(Debug, Default, Clone)]
pub struct CombinedTransactionFiltersDto {
    pub search_query: Option<String>,
    pub account_ids: Vec<Uuid>,
    pub asset_id: Option<i32>,
    pub category_ids: Vec<i32>,
    pub transaction_types: Vec<TransactionTypeFilterDto>,
    pub date_from: Option<OffsetDateTime>,
    pub date_to: Option<OffsetDateTime>,
}

#[derive(Debug, Clone, Copy)]
pub enum TransactionTypeFilterDto {
    Regular,
    CashTransferOut,
    CashTransferIn,
    CashDividend,
    AssetTransferOut,
    AssetTransferIn,
    AssetTrade,
    AssetSale,
    AssetPurchase,
    AssetDividend,
    AssetBalanceTransfer,
    AccountFees,
    CashBalanceTransfer,
    Interest,
    CurrencyExchange,
}

impl From<TransactionTypeFilterDto> for DatabaseTransactionTypes {
    fn from(value: TransactionTypeFilterDto) -> Self {
        match value {
            TransactionTypeFilterDto::Regular => Self::RegularTransaction,
            TransactionTypeFilterDto::CashTransferOut => Self::CashTransferOut,
            TransactionTypeFilterDto::CashTransferIn => Self::CashTransferIn,
            TransactionTypeFilterDto::CashDividend => Self::CashDividend,
            TransactionTypeFilterDto::AssetTransferOut => Self::AssetTransferOut,
            TransactionTypeFilterDto::AssetTransferIn => Self::AssetTransferIn,
            TransactionTypeFilterDto::AssetTrade => Self::AssetTrade,
            TransactionTypeFilterDto::AssetSale => Self::AssetSale,
            TransactionTypeFilterDto::AssetPurchase => Self::AssetPurchase,
            TransactionTypeFilterDto::AssetDividend => Self::AssetDividend,
            TransactionTypeFilterDto::AssetBalanceTransfer => Self::AssetBalanceTransfer,
            TransactionTypeFilterDto::AccountFees => Self::AccountFees,
            TransactionTypeFilterDto::CashBalanceTransfer => Self::CashBalanceTransfer,
            TransactionTypeFilterDto::Interest => Self::Interest,
            TransactionTypeFilterDto::CurrencyExchange => Self::CurrencyExchange,
        }
    }
}
