use sqlx::types::time::OffsetDateTime;
use sqlx::types::Uuid;

use super::paging_params::PaginationMode;

pub struct GetCombinedTransactionsParams {
    pub user_id: Uuid,
    pub pagination: PaginationMode,
    pub search_query: Option<String>,
    pub account_ids: Vec<Uuid>,
    pub asset_id: Option<i32>,
    pub category_ids: Vec<i32>,
    pub transaction_type_ids: Vec<i32>,
    pub date_from: Option<OffsetDateTime>,
    pub date_to: Option<OffsetDateTime>,
}
