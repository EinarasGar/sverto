use axum::{extract::Path, Json};
use business::dtos::combined_transaction_dto::CombinedTransactionItem;
use business::dtos::combined_transaction_filters_dto::CombinedTransactionFiltersDto;
use business::dtos::paging_dto::PaginationModeDto;
use business::dtos::transaction_dto::TransactionDto;
use itertools::Itertools;
use serde::Deserialize;

#[derive(Deserialize)]
pub(crate) struct TransactionIdPath {
    transaction_id: Uuid,
}
use uuid::Uuid;

use crate::{
    auth::AuthenticatedUserId,
    converters::{
        combined_items_to_category_ids_hashset, transaction_dtos_to_account_ids_hashset,
        transaction_dtos_to_asset_ids_hashset,
    },
    errors::{ApiError, ApiErrorResponse},
    extractors::{ValidatedJson, ValidatedMultiQuery, ValidatedQuery},
    states::{
        AccountsServiceState, AssetsServiceState, CategoryServiceState,
        TransactionGroupServiceState, TransactionManagementServiceState,
        TransactionMetadataServiceState,
    },
    view_models::{
        base_models::search::{
            CombinedTransactionsPage, CounterpartiesPage, CursorOrPaginatedSearchQuery,
            TransactionFiltersQuery,
        },
        errors::{DeleteResponses, GetResponses, UpdateResponses},
        transactions::{
            base_models::{counterparty::Counterparty, metadata_lookup::MetadataLookupTables},
            delete_transactions::DeleteTransactionsRequestViewModel,
            get_transactions::CombinedTransactionItemViewModel,
            set_visibility::{
                SetTransactionVisibilityRequestViewModel, SetTransactionsVisibilityRequestViewModel,
            },
            update_transaction::{
                UpdateTransactionRequestViewModel, UpdateTransactionResponseViewModel,
            },
            validation::Validatable,
        },
    },
};

/// Update existing
///
/// This is a generic update endpoint which does not assume whether transaction is individual or group.
/// It only updates the contents of the transaction without moving it.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/transactions/{transaction_id}",
    tag = "Transactions",
    operation_id = "Update an existing transaction.",
    request_body (
      content = UpdateTransactionRequestViewModel,
    ),
    responses(
        (status = 200, description = "Transaction updated successfully.", body = UpdateTransactionResponseViewModel),
        UpdateResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for which the transaction belongs to."),
        ("transaction_id" = Uuid, Path, description = "The id of the specific transaction to be updated."),
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, transaction_id = %transaction_id))]
pub async fn update_transaction(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(TransactionIdPath { transaction_id }): Path<TransactionIdPath>,
    TransactionManagementServiceState(service): TransactionManagementServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    ValidatedJson(params): ValidatedJson<UpdateTransactionRequestViewModel>,
) -> Result<Json<UpdateTransactionResponseViewModel>, ApiError> {
    params.transaction.validate()?;

    let dto: TransactionDto = params.transaction.into();

    let result = service
        .update_individual_transaction(user_id, transaction_id, dto)
        .await
        .map_err(ApiError::from_anyhow)?;

    let asset_ids = transaction_dtos_to_asset_ids_hashset(&[&result]);
    let account_ids = transaction_dtos_to_account_ids_hashset(&[&result]);

    let (assets, accounts) = tokio::try_join!(
        asset_service.get_assets(asset_ids),
        accounts_service.get_accounts(account_ids),
    )?;

    Ok(Json(UpdateTransactionResponseViewModel {
        transaction: result.into(),
        metadata: MetadataLookupTables {
            assets: assets.into_iter().map_into().collect(),
            accounts: accounts.into_iter().map_into().collect(),
            ..Default::default()
        },
    }))
}

/// Delete existing
///
/// Deleted any transaction, whether its individual or from a group.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/transactions/{transaction_id}",
    tag = "Transactions",
    operation_id = "Delete an existing transaction.",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the transaction belongs to."),
        ("transaction_id" = Uuid, Path, description = "The id of the transaction to be deleted."),
    ),
    responses(
        (status = 200, description = "Transaction deleted successfully."),
        DeleteResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, transaction_id = %transaction_id))]
pub async fn delete_transaction(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(TransactionIdPath { transaction_id }): Path<TransactionIdPath>,
    TransactionManagementServiceState(service): TransactionManagementServiceState,
) -> Result<(), ApiError> {
    service
        .delete_transactions(user_id, vec![transaction_id])
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(())
}

/// Delete multiple
///
/// Deletes any combination of individual transactions and whole transaction groups in one call.
/// Deleting a group also deletes every transaction inside it.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/transactions",
    tag = "Transactions",
    operation_id = "Delete multiple transactions and groups.",
    request_body(
        content = DeleteTransactionsRequestViewModel,
    ),
    responses(
        (status = 200, description = "Transactions deleted successfully."),
        (
            status = 422,
            description = "Validation error",
            body = ApiErrorResponse,
            content_type = "application/json"
        ),
        DeleteResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for which the transactions belong to."),
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn delete_transactions(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    TransactionGroupServiceState(service): TransactionGroupServiceState,
    ValidatedJson(body): ValidatedJson<DeleteTransactionsRequestViewModel>,
) -> Result<(), ApiError> {
    body.validate()?;
    service
        .delete_transactions_and_groups(
            user_id,
            body.transaction_ids.into_iter().unique().collect(),
            body.group_ids.into_iter().unique().collect(),
        )
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(())
}

/// Set Visibility
///
/// Sets a transaction's visibility: default, ghost (pending review), or hidden.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/transactions/{transaction_id}/visibility",
    tag = "Transactions",
    operation_id = "Set transaction visibility.",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the transaction belongs to."),
        ("transaction_id" = Uuid, Path, description = "The id of the transaction to update."),
    ),
    request_body(
        content = SetTransactionVisibilityRequestViewModel,
    ),
    responses(
        (status = 200, description = "Transaction visibility updated successfully."),
        UpdateResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, transaction_id = %transaction_id))]
pub async fn set_transaction_visibility(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(TransactionIdPath { transaction_id }): Path<TransactionIdPath>,
    TransactionManagementServiceState(service): TransactionManagementServiceState,
    ValidatedJson(body): ValidatedJson<SetTransactionVisibilityRequestViewModel>,
) -> Result<(), ApiError> {
    service
        .set_transactions_visibility(user_id, vec![transaction_id], body.visibility.to_business())
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(())
}

/// Set Visibility (bulk)
///
/// Sets visibility for multiple transactions at once: default, ghost (pending review), or hidden.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/transactions/visibility",
    tag = "Transactions",
    operation_id = "Set visibility for multiple transactions.",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the transactions belong to."),
    ),
    request_body(
        content = SetTransactionsVisibilityRequestViewModel,
    ),
    responses(
        (status = 200, description = "Transaction visibility updated successfully."),
        UpdateResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn set_transactions_visibility(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    TransactionManagementServiceState(service): TransactionManagementServiceState,
    ValidatedJson(body): ValidatedJson<SetTransactionsVisibilityRequestViewModel>,
) -> Result<(), ApiError> {
    body.validate()?;
    service
        .set_transactions_visibility(user_id, body.transaction_ids, body.visibility.to_business())
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(())
}

/// Get all
///
/// Retrieves a list of all individual and grouped transactions
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/transactions",
    tag = "Transactions",
    responses(
        (status = 200, description = "Transactions retrieved successfully.", body = CombinedTransactionsPage),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for which the transaction belongs to."),
        CursorOrPaginatedSearchQuery,
        TransactionFiltersQuery
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn get_transactions(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    ValidatedQuery(query_params): ValidatedQuery<CursorOrPaginatedSearchQuery>,
    ValidatedMultiQuery(filters): ValidatedMultiQuery<TransactionFiltersQuery>,
    TransactionManagementServiceState(service): TransactionManagementServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    CategoryServiceState(category_service): CategoryServiceState,
) -> Result<Json<CombinedTransactionsPage>, ApiError> {
    let pagination = PaginationModeDto::from(&query_params);

    let result = service
        .get_combined_transactions(
            user_id,
            pagination,
            CombinedTransactionFiltersDto {
                search_query: query_params.query,
                account_ids: filters.account_id,
                asset_id: filters.asset_id,
                category_ids: filters.category_id,
                transaction_types: filters
                    .transaction_type
                    .into_iter()
                    .map(Into::into)
                    .collect(),
                date_from: filters.date_from,
                date_to: filters.date_to,
            },
        )
        .await?;

    let all_tx_refs: Vec<_> = result
        .results
        .iter()
        .flat_map(|item| match item {
            CombinedTransactionItem::Individual(tx) => vec![tx],
            CombinedTransactionItem::Group(grp) => grp.transactions.iter().collect(),
        })
        .collect();
    let asset_ids = transaction_dtos_to_asset_ids_hashset(&all_tx_refs);
    let account_ids = transaction_dtos_to_account_ids_hashset(&all_tx_refs);
    let category_ids = combined_items_to_category_ids_hashset(&result.results);

    let (assets, accounts, categories) = tokio::try_join!(
        asset_service.get_assets(asset_ids),
        accounts_service.get_accounts(account_ids),
        category_service.get_categories(category_ids),
    )?;

    let next_cursor = if result.has_more {
        result.next_cursor
    } else {
        None
    };

    let ret = CombinedTransactionsPage {
        results: result
            .results
            .into_iter()
            .map(CombinedTransactionItemViewModel::try_from)
            .collect::<Result<Vec<_>, _>>()?,
        has_more: result.has_more,
        next_cursor,
        total_results: result.total_results,
        lookup_tables: MetadataLookupTables {
            assets: assets.into_iter().map_into().collect(),
            accounts: accounts.into_iter().map_into().collect(),
            categories: categories.into_iter().map_into().collect(),
        },
    };

    Ok(Json(ret))
}

/// Search counterparties
///
/// Names the user has recorded as the other side of transfers, most recently used first.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/counterparties",
    tag = "Transactions",
    responses(
        (status = 200, description = "Counterparties retrieved successfully.", body = CounterpartiesPage),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for which the counterparties belong to."),
        CursorOrPaginatedSearchQuery
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn search_counterparties(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    ValidatedQuery(query_params): ValidatedQuery<CursorOrPaginatedSearchQuery>,
    TransactionMetadataServiceState(service): TransactionMetadataServiceState,
) -> Result<Json<CounterpartiesPage>, ApiError> {
    let pagination = PaginationModeDto::from(&query_params);
    let result = service
        .search_counterparties(user_id, query_params.query, pagination)
        .await?;

    Ok(Json(CounterpartiesPage {
        results: result
            .results
            .into_iter()
            .map(Counterparty::from_trusted)
            .collect(),
        has_more: result.has_more,
        next_cursor: result.next_cursor,
        total_results: result.total_results,
    }))
}

// #[tracing::instrument(skip_all, err)]
// pub async fn post_transactions_by_group_id(
//     Path((user_id, group_id)): Path<(Uuid, Uuid)>,
//     TransactionServiceState(transaction_service): TransactionServiceState,
//     AuthenticatedUserState(_auth): AuthenticatedUserState,
//     Json(params): Json<UpdateTransactionGroupViewModel>,
// ) -> Result<Json<TransactionGroupListViewModel>, ApiError> {
//     //check id
//     let insert_result = transaction_service
//         .update_transaction_group(user_id, params.clone().into())
//         .await?;

//     if group_id != params.id {
//         //TODO: Need to do proper error handling
//         return Err(AuthError::Unauthorized.into());
//     }

//     let response = TransactionGroupListViewModel {
//         groups: vec![insert_result.into()],
//         assets_lookup_table: Vec::new(),
//     };
//     Ok(response.into())
// }

// #[allow(unused_variables)]
// #[tracing::instrument(skip_all, err)]
// pub async fn delete_transactions_by_group_id(
//     Path((user_id, group_id)): Path<(Uuid, Uuid)>,
//     TransactionServiceState(transaction_service): TransactionServiceState,
//     AuthenticatedUserState(auth): AuthenticatedUserState,
// ) -> Result<(), ApiError> {
//     transaction_service
//         .delete_transaction_group(group_id)
//         .await?;
//     Ok(())
// }

// #[tracing::instrument(skip_all, err)]
// pub async fn get_transactions(
//     Path(user_id): Path<Uuid>,
//     AssetsServiceState(assets_service): AssetsServiceState,
//     TransactionServiceState(transaction_service): TransactionServiceState,
//     AuthenticatedUserState(_auth): AuthenticatedUserState,
// ) -> Result<Json<TransactionGroupListViewModel>, ApiError> {
//     let transactions = transaction_service.get_transaction_groups(user_id).await?;

//     let mut unique_asset_ids: HashSet<i32> = HashSet::new();
//     transactions.iter().for_each(|val| {
//         val.transactions.iter().for_each(|dto| {
//             unique_asset_ids.insert(dto.asset_id);
//         });
//     });

//     let mut assets_lookup_vec: Vec<AssetViewModel> = Vec::new();
//     for asset_id in unique_asset_ids.drain() {
//         let dto = assets_service.get_asset(asset_id).await?;
//         assets_lookup_vec.push(dto.into());
//     }

//     let response = TransactionGroupListViewModel {
//         groups: transactions.iter().map(|val| val.clone().into()).collect(),
//         assets_lookup_table: assets_lookup_vec,
//     };
//     Ok(response.into())
// }
