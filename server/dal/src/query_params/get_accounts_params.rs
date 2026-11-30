use std::collections::HashSet;

use sqlx::types::Uuid;

pub struct GetAccountsParams {
    pub search_type: GetAccountsParamsSeachType,
    pub include_metadata: bool,
    pub include_inactive: bool,
    pub suggested_currency_type: Option<i32>,
    pub user_id: Option<Uuid>,
}

impl GetAccountsParams {
    pub fn by_id_with_metadata(user_id: Uuid, id: Uuid) -> Self {
        Self {
            search_type: GetAccountsParamsSeachType::ById(id),
            include_metadata: true,
            include_inactive: false,
            suggested_currency_type: None,
            user_id: Some(user_id),
        }
    }

    pub fn by_user_id_with_metadata(user_id: Uuid, currency_type: i32) -> Self {
        Self {
            search_type: GetAccountsParamsSeachType::ByUserId(user_id),
            include_metadata: true,
            include_inactive: false,
            suggested_currency_type: Some(currency_type),
            user_id: None,
        }
    }

    pub fn owned_by_ids(user_id: Uuid, ids: HashSet<Uuid>) -> Self {
        Self {
            search_type: GetAccountsParamsSeachType::ByIds(ids),
            include_metadata: false,
            include_inactive: true,
            suggested_currency_type: None,
            user_id: Some(user_id),
        }
    }

    pub fn by_ids(ids: HashSet<Uuid>) -> Self {
        Self {
            search_type: GetAccountsParamsSeachType::ByIds(ids),
            include_metadata: false,
            include_inactive: false,
            suggested_currency_type: None,
            user_id: None,
        }
    }
}

pub enum GetAccountsParamsSeachType {
    ByIds(HashSet<Uuid>),
    ById(Uuid),
    ByUserId(Uuid),
}
