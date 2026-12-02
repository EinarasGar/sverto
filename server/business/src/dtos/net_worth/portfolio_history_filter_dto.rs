use uuid::Uuid;

#[derive(Clone, Debug, Default)]
pub struct PortfolioHistoryFilterDto {
    pub account_id: Option<Uuid>,
    pub asset_id: Option<i32>,
    pub exclude_liabilities: bool,
    pub excluded_account_ids: Vec<Uuid>,
}
