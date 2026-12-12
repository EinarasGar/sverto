use sqlx::types::time::OffsetDateTime;
use sqlx::types::Uuid;

use super::paging_params::{CursorPagingParams, PagingParams};

pub enum GroupFilter {
    IndividualOnly,
    GroupedOnly,
    All,
    ByGroupId(Uuid),
}

pub struct GetTransactionWithEntriesParams {
    pub search_type: GetTransactionWithEntriesParamsSeachType,
    pub paging: Option<PagingParams>,
    pub apply_ownership_share: bool,
    pub account_filter: Option<Uuid>,
    pub asset_filter: Option<i32>,
    pub excluded_account_types: Vec<i32>,
    pub group_filter: GroupFilter,
    pub search_query: Option<String>,
    pub cursor_paging: Option<CursorPagingParams>,
    pub transaction_type_ids: Option<Vec<i32>>,
    pub date_from: Option<OffsetDateTime>,
    pub date_to: Option<OffsetDateTime>,
}

impl GetTransactionWithEntriesParams {
    pub fn by_transaction_id(transaction_id: Uuid) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::ByTransactionId(transaction_id),
            paging: None,
            apply_ownership_share: false,
            account_filter: None,
            asset_filter: None,
            excluded_account_types: vec![],
            group_filter: GroupFilter::All,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }

    pub fn by_transaction_ids(transaction_ids: Vec<Uuid>) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::ByTransactionIds(
                transaction_ids,
            ),
            paging: None,
            apply_ownership_share: false,
            account_filter: None,
            asset_filter: None,
            excluded_account_types: vec![],
            group_filter: GroupFilter::All,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }

    pub fn by_user_id(user_id: Uuid) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::ByUserId(user_id),
            paging: None,
            apply_ownership_share: false,
            account_filter: None,
            asset_filter: None,
            excluded_account_types: vec![],
            group_filter: GroupFilter::All,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }

    pub fn by_user_id_with_ownership(user_id: Uuid) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::ByUserId(user_id),
            paging: None,
            apply_ownership_share: true,
            account_filter: None,
            asset_filter: None,
            excluded_account_types: vec![],
            group_filter: GroupFilter::All,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }

    pub fn shared_with_other_accounts(user_id: Uuid, account_id: Uuid) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::SharedWithOtherAccounts {
                user_id,
                account_id,
            },
            paging: None,
            apply_ownership_share: false,
            account_filter: None,
            asset_filter: None,
            excluded_account_types: vec![],
            group_filter: GroupFilter::All,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }

    pub fn by_user_id_paged_filtered(
        user_id: Uuid,
        paging_params: PagingParams,
        account_filter: Option<Uuid>,
        asset_filter: Option<i32>,
        excluded_account_types: Vec<i32>,
    ) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::ByUserId(user_id),
            paging: Some(paging_params),
            apply_ownership_share: false,
            account_filter,
            asset_filter,
            excluded_account_types,
            group_filter: GroupFilter::All,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }

    pub fn by_user_id_individual_only(user_id: Uuid) -> Self {
        Self {
            search_type: GetTransactionWithEntriesParamsSeachType::ByUserId(user_id),
            paging: None,
            apply_ownership_share: false,
            account_filter: None,
            asset_filter: None,
            excluded_account_types: vec![],
            group_filter: GroupFilter::IndividualOnly,
            search_query: None,
            cursor_paging: None,
            transaction_type_ids: None,
            date_from: None,
            date_to: None,
        }
    }
}

impl GetTransactionWithEntriesParams {
    pub fn individual_only(mut self) -> Self {
        self.group_filter = GroupFilter::IndividualOnly;
        self
    }
}

pub enum GetTransactionWithEntriesParamsSeachType {
    ByTransactionId(Uuid),
    ByTransactionIds(Vec<Uuid>),
    ByUserId(Uuid),
    SharedWithOtherAccounts { user_id: Uuid, account_id: Uuid },
}
