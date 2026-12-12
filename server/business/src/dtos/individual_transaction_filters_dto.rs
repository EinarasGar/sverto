use time::OffsetDateTime;
use uuid::Uuid;

use crate::dtos::combined_transaction_filters_dto::TransactionTypeFilterDto;

#[derive(Debug, Default, Clone)]
pub struct IndividualTransactionFiltersDto {
    pub search_query: Option<String>,
    pub account_id: Option<Uuid>,
    pub transaction_types: Option<Vec<TransactionTypeFilterDto>>,
    pub date_from: Option<OffsetDateTime>,
    pub date_to: Option<OffsetDateTime>,
}
