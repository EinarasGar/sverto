#[cfg(feature = "backend")]
use business::dtos::combined_transaction_filters_dto::TransactionTypeFilterDto;
#[cfg(feature = "backend")]
use business::dtos::paging_dto::PaginationModeDto;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::view_models::{
    assets::{base_models::lookup::AssetLookupTables, get_assets::GetAssetsLineResponseViewModel},
    categories::base_models::{
        category::CategoryWithId, metadata_lookup::CategoryMetadataLookupTables,
    },
    transactions::{
        base_models::{counterparty::Counterparty, metadata_lookup::MetadataLookupTables},
        get_transaction_group::GetTransactionGroupLineResponseViewModel,
        get_transactions::CombinedTransactionItemViewModel,
        transaction_types::RequiredTransactionWithId,
    },
};

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
#[serde(default)]
pub struct PaginatedSearchQuery {
    #[param(maximum = 100, minimum = 1, example = 10)]
    /// How many items to return in a single page
    pub count: u64,

    /// The index in the list of the fist element of the page.
    #[param(minimum = 0, example = 30)]
    pub start: u64,

    /// The search query
    pub query: Option<String>,
}

impl Default for PaginatedSearchQuery {
    fn default() -> Self {
        Self {
            count: 10,
            start: 0,
            query: None,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
#[serde(default)]
pub struct AssetTransactionsQuery {
    #[param(maximum = 100, minimum = 1, example = 10)]
    /// How many items to return in a single page
    pub count: u64,

    /// The index in the list of the fist element of the page.
    #[param(minimum = 0, example = 30)]
    pub start: u64,

    /// Leave out entries in credit card, mortgage and loan accounts
    pub exclude_liabilities: bool,
}

impl Default for AssetTransactionsQuery {
    fn default() -> Self {
        Self {
            count: 10,
            start: 0,
            exclude_liabilities: false,
        }
    }
}

macro_rules! define_page_schema {
    ($name:ident, $item:ty, $lookup:ty) => {
        #[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
        pub struct $name {
            /// One page of results
            #[schema(inline = false)]
            pub results: Vec<$item>,

            /// The total number of results available
            #[schema(example = 2203)]
            pub total_results: i32,

            /// The lookup tables for the results
            #[schema(inline = false)]
            pub lookup_tables: $lookup,
        }
    };
}

macro_rules! define_cursor_page_schema {
    ($name:ident, $item:ty, $lookup:ty) => {
        #[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
        pub struct $name {
            #[schema(inline = false)]
            pub results: Vec<$item>,
            pub has_more: bool,
            #[serde(skip_serializing_if = "Option::is_none")]
            pub next_cursor: Option<Uuid>,
            #[serde(skip_serializing_if = "Option::is_none")]
            pub total_results: Option<i64>,
            #[schema(inline = false)]
            pub lookup_tables: $lookup,
        }
    };
}

define_page_schema!(
    AssetsPage,
    GetAssetsLineResponseViewModel,
    AssetLookupTables
);
define_page_schema!(
    AccountTransactionsPage,
    RequiredTransactionWithId,
    MetadataLookupTables
);
define_page_schema!(
    SearchCategoriesResponseViewModel,
    CategoryWithId,
    CategoryMetadataLookupTables
);

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
#[serde(default)]
pub struct CursorOrPaginatedSearchQuery {
    #[param(maximum = 100, minimum = 1, example = 10)]
    pub limit: u64,
    pub cursor: Option<Uuid>,
    #[param(minimum = 0, example = 0)]
    pub start: Option<u64>,
    #[param(maximum = 100, minimum = 1)]
    pub count: Option<u64>,
    pub query: Option<String>,
}

impl Default for CursorOrPaginatedSearchQuery {
    fn default() -> Self {
        Self {
            limit: 10,
            cursor: None,
            start: None,
            count: None,
            query: None,
        }
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum TransactionTypeFilter {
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

#[cfg(feature = "backend")]
impl From<TransactionTypeFilter> for TransactionTypeFilterDto {
    fn from(value: TransactionTypeFilter) -> Self {
        match value {
            TransactionTypeFilter::Regular => Self::Regular,
            TransactionTypeFilter::CashTransferOut => Self::CashTransferOut,
            TransactionTypeFilter::CashTransferIn => Self::CashTransferIn,
            TransactionTypeFilter::CashDividend => Self::CashDividend,
            TransactionTypeFilter::AssetTransferOut => Self::AssetTransferOut,
            TransactionTypeFilter::AssetTransferIn => Self::AssetTransferIn,
            TransactionTypeFilter::AssetTrade => Self::AssetTrade,
            TransactionTypeFilter::AssetSale => Self::AssetSale,
            TransactionTypeFilter::AssetPurchase => Self::AssetPurchase,
            TransactionTypeFilter::AssetDividend => Self::AssetDividend,
            TransactionTypeFilter::AssetBalanceTransfer => Self::AssetBalanceTransfer,
            TransactionTypeFilter::AccountFees => Self::AccountFees,
            TransactionTypeFilter::CashBalanceTransfer => Self::CashBalanceTransfer,
            TransactionTypeFilter::Interest => Self::Interest,
            TransactionTypeFilter::CurrencyExchange => Self::CurrencyExchange,
        }
    }
}

/// Narrows a transaction listing. Filters combine: a row must satisfy every one that is set,
/// and any one value of a filter that takes several.
#[derive(Clone, Debug, Default, Serialize, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
#[serde(default)]
pub struct TransactionFiltersQuery {
    /// Only transactions with an entry on one of these accounts
    pub account_id: Vec<Uuid>,
    /// Only transactions in this asset, including dividends it paid
    pub asset_id: Option<i32>,
    /// Only transactions in one of these categories
    pub category_id: Vec<i32>,
    /// Only transactions of one of these types
    pub transaction_type: Vec<TransactionTypeFilter>,
    /// Unix seconds. Only transactions dated at or after this moment
    #[serde(with = "time::serde::timestamp::option")]
    #[param(value_type = Option<i64>)]
    pub date_from: Option<time::OffsetDateTime>,
    /// Unix seconds. Only transactions dated at or before this moment
    #[serde(with = "time::serde::timestamp::option")]
    #[param(value_type = Option<i64>)]
    pub date_to: Option<time::OffsetDateTime>,
}

#[cfg(feature = "backend")]
const MAX_PAGE_SIZE: u64 = 100;

#[cfg(feature = "backend")]
impl From<&CursorOrPaginatedSearchQuery> for PaginationModeDto {
    fn from(query: &CursorOrPaginatedSearchQuery) -> Self {
        if let Some(cursor_id) = query.cursor {
            PaginationModeDto::Cursor {
                cursor_id,
                limit: query.limit.min(MAX_PAGE_SIZE),
            }
        } else if let (Some(start), Some(count)) = (query.start, query.count) {
            PaginationModeDto::Offset {
                start,
                count: count.min(MAX_PAGE_SIZE),
            }
        } else {
            PaginationModeDto::CursorFirstPage {
                limit: query.limit.min(MAX_PAGE_SIZE),
            }
        }
    }
}

define_cursor_page_schema!(
    IndividualTransactionsPage,
    RequiredTransactionWithId,
    MetadataLookupTables
);
define_cursor_page_schema!(
    TransactionGroupsPage,
    GetTransactionGroupLineResponseViewModel,
    MetadataLookupTables
);
define_cursor_page_schema!(
    CombinedTransactionsPage,
    CombinedTransactionItemViewModel,
    MetadataLookupTables
);

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CounterpartiesPage {
    pub results: Vec<Counterparty>,
    pub has_more: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub next_cursor: Option<Uuid>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub total_results: Option<i64>,
}
