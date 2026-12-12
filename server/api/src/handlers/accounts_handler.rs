use std::collections::HashMap;

use axum::{extract::Path, Json};
use itertools::Itertools;
use serde::Deserialize;
use uuid::Uuid;

#[derive(Deserialize)]
pub(crate) struct AccountIdPath {
    account_id: Uuid,
}

use crate::{
    auth::AuthenticatedUserId,
    errors::ApiError,
    extractors::ValidatedJson,
    states::AccountsServiceState,
    view_models::accounts::base_models::account_identifier::AccountIdentifierViewModel,
    view_models::accounts::base_models::ownership_share::OwnershipShare,
    view_models::accounts::{
        add_account::{AddAccountRequestViewModel, AddAccountResponseViewModel},
        base_models::{
            account::IdentifiableAccount, account_id::RequiredAccountId,
            account_liquidity_type::IdentifiableAccountLiquidityTypeViewModel,
            account_type::IdentifiableAccountTypeViewModel, account_type_id::AccountTypeId,
            liquidity_type_id::RequiredLiquidityTypeId,
            metadata_lookup::AccountMetadataLookupTables,
        },
        get_account::GetAccountResponseViewModel,
        get_account_deletion_preview::GetAccountDeletionPreviewResponseViewModel,
        get_account_liquidity_types::GetAccountLiquidityTypesResponseViewModel,
        get_account_types::GetAccountTypesResponseViewModel,
        get_accounts::GetAccountsResponseViewModel,
        set_account_hidden::SetAccountHiddenRequestViewModel,
        update_account::UpdateAccountViewModel,
    },
    view_models::assets::base_models::{
        asset::{Asset, IdentifiableAsset, IdentifiableAssetViewModel},
        asset_id::RequiredAssetId,
        asset_name::AssetName,
        asset_ticker::AssetTicker,
        asset_type_id::RequiredAssetTypeId,
    },
    view_models::errors::{CreateResponses, DeleteResponses, GetResponses, UpdateResponses},
    view_models::transactions::validation::Validatable,
};

/// Get Account
///
/// Gets a specific account of the user with metadata.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/accounts/{account_id}",
    tag = "Accounts",
    responses(
        (status = 200, description = "Account retrieved successfully.", body = GetAccountResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
        ("account_id" = Uuid, Path, description = "Id of the account to retrieve.")
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, account_id = %account_id))]
pub async fn get_account(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AccountIdPath { account_id }): Path<AccountIdPath>,
    AccountsServiceState(account_service): AccountsServiceState,
) -> Result<Json<GetAccountResponseViewModel>, ApiError> {
    let account = account_service
        .get_account_with_metadata(user_id, account_id)
        .await?;

    let ret = GetAccountResponseViewModel {
        liquidity_type: account.liquidity_type.clone().into(),
        ownership_share: OwnershipShare::from_trusted(account.ownership_share),
        hidden: account.hidden,
        identifiers: account
            .identifiers
            .iter()
            .map(|i| AccountIdentifierViewModel {
                kind: i.kind.into(),
                value: i.value.clone(),
            })
            .collect(),
        account: account.into(),
    };

    Ok(ret.into())
}

/// Get Accounts
///
/// Gets all accounts and its metadata associated with user
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/accounts",
    tag = "Accounts",
    responses(
        (status = 200, description = "Accounts retrieved successfully.", body = GetAccountsResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn get_accounts(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AccountsServiceState(account_service): AccountsServiceState,
) -> Result<Json<GetAccountsResponseViewModel>, ApiError> {
    let account = account_service
        .get_user_accounts_with_metadata(user_id)
        .await?;

    let mut account_types_hashmap: HashMap<i32, IdentifiableAccountTypeViewModel> = HashMap::new();
    let mut account_liquidity_types_hashmap: HashMap<
        i32,
        IdentifiableAccountLiquidityTypeViewModel,
    > = HashMap::new();
    let mut assets_hashmap: HashMap<i32, IdentifiableAssetViewModel> = HashMap::new();

    account.iter().for_each(|x| {
        account_types_hashmap
            .entry(x.account_type.id)
            .or_insert_with(|| IdentifiableAccountTypeViewModel {
                name: x.account_type.name.clone(),
                id: AccountTypeId(x.account_type.id),
            });

        account_liquidity_types_hashmap
            .entry(x.liquidity_type.id)
            .or_insert_with(|| IdentifiableAccountLiquidityTypeViewModel {
                name: x.liquidity_type.name.clone(),
                id: RequiredLiquidityTypeId(x.liquidity_type.id),
            });

        if let Some(currency) = &x.suggested_currency {
            assets_hashmap
                .entry(currency.id)
                .or_insert_with(|| IdentifiableAsset {
                    asset_id: RequiredAssetId(currency.id),
                    asset: Asset {
                        ticker: AssetTicker::from_trusted(currency.ticker.clone()),
                        name: AssetName::from_trusted(currency.name.clone()),
                        asset_type: RequiredAssetTypeId(currency.asset_type),
                    },
                });
        }
    });

    let ret = GetAccountsResponseViewModel {
        accounts: account.into_iter().map(|x| x.into()).collect(),
        lookup_tables: AccountMetadataLookupTables {
            account_types: account_types_hashmap.values().cloned().collect(),
            account_liquidity_types: account_liquidity_types_hashmap.values().cloned().collect(),
            assets: assets_hashmap.values().cloned().collect(),
        },
    };

    Ok(ret.into())
}

/// Update Account
///
/// Updates a specific account of the user with metadata.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/accounts/{account_id}",
    tag = "Accounts",
    responses(
        (status = 200, description = "Account updated successfully.", body = UpdateAccountViewModel),
        UpdateResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
        ("account_id" = Uuid, Path, description = "Id of the account to update."),
    ),
    request_body (
        content = UpdateAccountViewModel,
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, account_id = %account_id))]
pub async fn update_account(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AccountIdPath { account_id }): Path<AccountIdPath>,
    AccountsServiceState(account_service): AccountsServiceState,
    ValidatedJson(body): ValidatedJson<UpdateAccountViewModel>,
) -> Result<Json<UpdateAccountViewModel>, ApiError> {
    body.validate()?;

    account_service
        .update_user_account(user_id, account_id, body.clone().into())
        .await
        .map_err(ApiError::from_anyhow)?;

    Ok(body.into())
}

/// Add Account
///
/// Adds a new account to the user.
#[utoipa::path(
    post,
    path = "/api/users/{user_id}/accounts",
    tag = "Accounts",
    responses(
        (status = 201, description = "Account created successfully.", body = AddAccountResponseViewModel),
        CreateResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
    ),
    request_body (
        content = AddAccountRequestViewModel,
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn add_account(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AccountsServiceState(account_service): AccountsServiceState,
    ValidatedJson(body): ValidatedJson<AddAccountRequestViewModel>,
) -> Result<Json<AddAccountResponseViewModel>, ApiError> {
    body.validate()?;

    let new_id = account_service
        .add_user_account(user_id, body.clone().into())
        .await
        .map_err(ApiError::from_anyhow)?;

    let ret = AddAccountResponseViewModel {
        ownership_share: body.ownership_share,
        liquidity_type: body.liquidity_type,
        identifiers: body.identifiers,
        account: IdentifiableAccount {
            account_id: RequiredAccountId(new_id),
            account: body.account,
        },
    };

    Ok(ret.into())
}

/// Delete Account
///
/// Marks account as inactive so that its unavailable anymore.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/accounts/{account_id}",
    tag = "Accounts",
    responses(
        (status = 200, description = "Account deleted. Its own transactions are erased; transactions shared with other accounts keep only their side."),
        DeleteResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
        ("account_id" = Uuid, Path, description = "Id of the account to delete."),
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, account_id = %account_id))]
pub async fn delete_account(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AccountIdPath { account_id }): Path<AccountIdPath>,
    AccountsServiceState(account_service): AccountsServiceState,
) -> Result<(), ApiError> {
    account_service
        .delete_user_account(user_id, account_id)
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(())
}

/// Get Account Deletion Preview
///
/// Counts what deleting the account would erase and rewrite.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/accounts/{account_id}/deletion-preview",
    tag = "Accounts",
    responses(
        (status = 200, description = "Deletion preview.", body = GetAccountDeletionPreviewResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
        ("account_id" = Uuid, Path, description = "Id of the account."),
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, account_id = %account_id))]
pub async fn get_account_deletion_preview(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AccountIdPath { account_id }): Path<AccountIdPath>,
    AccountsServiceState(account_service): AccountsServiceState,
) -> Result<Json<GetAccountDeletionPreviewResponseViewModel>, ApiError> {
    let preview = account_service
        .get_account_deletion_preview(user_id, account_id)
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(Json(preview.into()))
}

/// Set Account Hidden
///
/// Hides the account from account lists and pickers, or shows it again. Its transactions keep
/// counting everywhere.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/accounts/{account_id}/hidden",
    tag = "Accounts",
    request_body(
        content = SetAccountHiddenRequestViewModel,
    ),
    responses(
        (status = 200, description = "Account visibility updated."),
        UpdateResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique Identifier of the user."),
        ("account_id" = Uuid, Path, description = "Id of the account."),
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, account_id = %account_id))]
pub async fn set_account_hidden(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AccountIdPath { account_id }): Path<AccountIdPath>,
    AccountsServiceState(account_service): AccountsServiceState,
    ValidatedJson(body): ValidatedJson<SetAccountHiddenRequestViewModel>,
) -> Result<(), ApiError> {
    account_service
        .set_account_hidden(user_id, account_id, body.hidden)
        .await
        .map_err(ApiError::from_anyhow)
}

/// Get Account Types
///
/// Retrieves all available account types
#[utoipa::path(
    get,
    path = "/api/accounts/types",
    tag = "Accounts",
    responses(
        (status = 200, description = "List of available account types.", body = GetAccountTypesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn get_account_types(
    AccountsServiceState(account_service): AccountsServiceState,
) -> Result<Json<GetAccountTypesResponseViewModel>, ApiError> {
    let dtos = account_service.get_account_types().await?;
    let ret = GetAccountTypesResponseViewModel {
        account_types: dtos.into_iter().map_into().collect(),
    };
    Ok(ret.into())
}

/// Get Account Liquidity Types
///
/// Retrieves all available account liquidity types
#[utoipa::path(
    get,
    path = "/api/accounts/liquidity-types",
    tag = "Accounts",
    responses(
        (status = 200, description = "List of available account liquidity types.", body = GetAccountLiquidityTypesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn get_account_liquidity_types(
    AccountsServiceState(account_service): AccountsServiceState,
) -> Result<Json<GetAccountLiquidityTypesResponseViewModel>, ApiError> {
    let dtos = account_service.get_account_liquidity_types().await?;
    let ret = GetAccountLiquidityTypesResponseViewModel {
        account_liquidity_types: dtos.into_iter().map_into().collect(),
    };
    Ok(ret.into())
}
