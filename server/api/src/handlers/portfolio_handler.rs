use std::collections::HashSet;

use axum::{extract::Path, Json};
use business::dtos::{
    assets::{asset_id_dto::AssetIdDto, asset_pair_ids_dto::AssetPairIdsDto},
    net_worth::{portfolio_history_filter_dto::PortfolioHistoryFilterDto, range_dto::RangeDto},
    portfolio::overview::PortfolioOverviewType,
};
use itertools::Itertools;
use serde::Deserialize;
use uuid::Uuid;

use crate::{
    auth::AuthenticatedUserId,
    errors::ApiError,
    extractors::{ValidatedMultiQuery, ValidatedQuery},
    states::{
        AccountsServiceState, AssetRatesServiceState, AssetsServiceState,
        PortfolioOverviewServiceState, PortfolioServiceState, UsersServiceState,
    },
    view_models::{
        accounts::base_models::account_id::RequiredAccountId,
        assets::base_models::asset_id::RequiredAssetId,
        errors::GetResponses,
        portfolio::{
            base_models::metadata_lookup::HoldingsMetadataLookupTables,
            get_asset_history::GetPortfolioAssetHistoryRequestParams,
            get_holdings::{GetHoldingsResponseViewModel, GetHoldingsResponseViewModelRow},
            get_networth_history::{
                GetNetWorthHistoryRequestParams, GetNetWorthHistoryResponseViewModel,
                NetWorthHistoryFiltersQuery,
            },
            get_overview::{GetPortfolioOverviewQueryParams, GetPortfolioOverviewViewModel},
        },
    },
};

#[derive(Deserialize, Debug)]
pub struct GetPortfolioQueryParams {
    default_asset_id: Option<i32>,
    apply_ownership_share: Option<bool>,
    include_zero_balances: Option<bool>,
}

#[derive(Deserialize)]
pub(crate) struct AssetIdPath {
    asset_id: i32,
}

/// Get Holdings
///
/// Returns a list of assets that user holds and their current value.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/portfolio/holdings",
    tag = "Portfolio",
    responses(
        (status = 200, description = "Portfolio holdings returned", body = GetHoldingsResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for who to retrieve holdings"),
        ("default_asset_id" = Option<i32>, Query, description = "Default asset id to use for retrieving current value of units. If not provided, the default asset id from the user will be used"),
        ("include_zero_balances" = Option<bool>, Query, description = "Also return assets an account has held before and now holds none of. Off by default"),
    )
)]
#[allow(clippy::too_many_arguments)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn get_holdings(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    ValidatedQuery(query_params): ValidatedQuery<GetPortfolioQueryParams>,
    PortfolioOverviewServiceState(portfolio_service): PortfolioOverviewServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
    UsersServiceState(user_service): UsersServiceState,
) -> Result<Json<GetHoldingsResponseViewModel>, ApiError> {
    let default_asset = match query_params.default_asset_id {
        Some(id) => id,
        None => user_service
            .get_default_asset(user_id)
            .await?
            .ok_or_else(|| ApiError::Conflict("User has no base currency set".to_string()))?,
    };

    let holdings = portfolio_service
        .get_holdings(
            user_id,
            query_params.apply_ownership_share.unwrap_or(true),
            query_params.include_zero_balances.unwrap_or(false),
        )
        .await?;

    let account_ids: HashSet<Uuid> = holdings.iter().map(|x| x.account_id).collect();
    let asset_ids: HashSet<i32> = holdings.iter().map(|x| x.asset_id).collect();
    let asset_ids2: HashSet<AssetIdDto> = holdings.iter().map(|x| AssetIdDto(x.asset_id)).collect();

    let (assets, accounts, rates) = tokio::try_join!(
        asset_service.get_assets(asset_ids),
        accounts_service.get_accounts(account_ids),
        asset_rates_service.get_pairs_latest_converted(asset_ids2, AssetIdDto(default_asset)),
    )?;

    let response = GetHoldingsResponseViewModel {
        holdings: holdings
            .into_iter()
            .map(|x| {
                let rate = rates.get(&AssetPairIdsDto::new(
                    AssetIdDto(x.asset_id),
                    AssetIdDto(default_asset),
                ));
                GetHoldingsResponseViewModelRow {
                    account_id: RequiredAccountId(x.account_id),
                    asset_id: RequiredAssetId(x.asset_id),
                    units: x.units,
                    value: rate.map(|rate| x.units * rate.rate),
                }
            })
            .collect(),
        lookup_tables: HoldingsMetadataLookupTables {
            accounts: accounts.into_iter().map_into().collect(),
            assets: assets.into_iter().map_into().collect(),
        },
    };

    Ok(response.into())
}

/// Get Net Worth History
///
/// Returns a list of net worth of an user at specific points in time, depending on the range provided.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/portfolio/history",
    tag = "Portfolio",
    responses(
        (status = 200, description = "Portfolio history calculated successfully", body = GetNetWorthHistoryResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for who to retrieve net worth history"),
        GetNetWorthHistoryRequestParams,
        NetWorthHistoryFiltersQuery
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn get_networth_history(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    ValidatedQuery(query_params): ValidatedQuery<GetNetWorthHistoryRequestParams>,
    ValidatedMultiQuery(filters): ValidatedMultiQuery<NetWorthHistoryFiltersQuery>,
    PortfolioServiceState(portfolio_service): PortfolioServiceState,
    UsersServiceState(user_service): UsersServiceState,
) -> Result<Json<GetNetWorthHistoryResponseViewModel>, ApiError> {
    let range = RangeDto::StringBased(query_params.range.clone());
    let default_asset = AssetIdDto(match &query_params.default_asset_id {
        Some(id) => id.0,
        None => user_service
            .get_default_asset(user_id)
            .await?
            .ok_or_else(|| ApiError::Conflict("User has no base currency set".to_string()))?,
    });

    let history = portfolio_service
        .get_full_portfolio_history(
            user_id,
            default_asset,
            range,
            PortfolioHistoryFilterDto {
                excluded_account_ids: filters.exclude_account_id,
                ..Default::default()
            },
        )
        .await?;

    let response = GetNetWorthHistoryResponseViewModel {
        sums: history.into_iter().map_into().collect(),
        range: query_params.range.to_string(),
    };

    Ok(response.into())
}

/// Get Portfolio Asset History
///
/// Returns the value of one asset held across all accounts at specific points in time, depending on the range provided.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/portfolio/assets/{asset_id}/history",
    tag = "Portfolio",
    responses(
        (status = 200, description = "Portfolio asset history calculated successfully", body = GetNetWorthHistoryResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for who to retrieve asset history"),
        ("asset_id" = i32, Path, description = "Asset ID"),
        GetPortfolioAssetHistoryRequestParams
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = asset_id))]
pub async fn get_portfolio_asset_history(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id }): Path<AssetIdPath>,
    ValidatedQuery(query_params): ValidatedQuery<GetPortfolioAssetHistoryRequestParams>,
    PortfolioServiceState(portfolio_service): PortfolioServiceState,
    UsersServiceState(user_service): UsersServiceState,
) -> Result<Json<GetNetWorthHistoryResponseViewModel>, ApiError> {
    let range = RangeDto::StringBased(query_params.range.clone());
    let default_asset = AssetIdDto(match &query_params.default_asset_id {
        Some(id) => id.0,
        None => user_service
            .get_default_asset(user_id)
            .await?
            .ok_or_else(|| ApiError::Conflict("User has no base currency set".to_string()))?,
    });

    let history = portfolio_service
        .get_full_portfolio_history(
            user_id,
            default_asset,
            range,
            PortfolioHistoryFilterDto {
                account_id: None,
                asset_id: Some(asset_id),
                exclude_liabilities: query_params.exclude_liabilities,
                ..Default::default()
            },
        )
        .await?;

    let response = GetNetWorthHistoryResponseViewModel {
        sums: history.into_iter().map_into().collect(),
        range: query_params.range.to_string(),
    };

    Ok(response.into())
}

/// Get Portfolio Overview
///
/// Retunrs information about the entire portfolio and statistics such as gains/losses
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/portfolio/overview",
    tag = "Portfolio",
    responses(
        (status = 200, description = "Portfolio Overview", body = GetPortfolioOverviewViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for who to retrieve net worth history"),
        GetPortfolioOverviewQueryParams
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn get_portfolio_overview(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    ValidatedQuery(query_params): ValidatedQuery<GetPortfolioOverviewQueryParams>,
    PortfolioOverviewServiceState(portfolio_service): PortfolioOverviewServiceState,
    UsersServiceState(user_service): UsersServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
) -> Result<Json<GetPortfolioOverviewViewModel>, ApiError> {
    let default_asset = match query_params.default_asset_id {
        Some(id) => AssetIdDto(id),
        None => AssetIdDto(
            user_service
                .get_default_asset(user_id)
                .await?
                .ok_or_else(|| ApiError::Conflict("User has no base currency set".to_string()))?,
        ),
    };

    let overview = portfolio_service
        .get_portfolio_overview(default_asset, user_id, None, None)
        .await?;

    let account_ids = overview
        .portfolios
        .iter()
        .map(|x| match x {
            PortfolioOverviewType::Asset(a) => a.account_id,
            PortfolioOverviewType::Cash(c) => c.account_id,
        })
        .collect::<HashSet<Uuid>>();

    let asset_ids = overview
        .portfolios
        .iter()
        .map(|x| match x {
            PortfolioOverviewType::Asset(a) => a.asset_id,
            PortfolioOverviewType::Cash(c) => c.asset_id,
        })
        .collect::<HashSet<i32>>();

    let (assets, accounts) = tokio::try_join!(
        asset_service.get_assets(asset_ids),
        accounts_service.get_accounts(account_ids),
    )?;

    let response = GetPortfolioOverviewViewModel {
        portfolios: overview.into(),
        lookup_tables: HoldingsMetadataLookupTables {
            accounts: accounts.into_iter().map_into().collect(),
            assets: assets.into_iter().map_into().collect(),
        },
    };

    Ok(response.into())
}

/// Get Portfolio Asset Overview
///
/// Returns portfolio overview scoped to a specific asset across all accounts.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/portfolio/assets/{asset_id}/overview",
    tag = "Portfolio",
    responses(
        (status = 200, description = "Portfolio Asset Overview", body = GetPortfolioOverviewViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id for who to retrieve asset portfolio overview"),
        ("asset_id" = i32, Path, description = "Asset ID"),
        GetPortfolioOverviewQueryParams
    ),
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = asset_id))]
pub async fn get_portfolio_asset_overview(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id }): Path<AssetIdPath>,
    ValidatedQuery(query_params): ValidatedQuery<GetPortfolioOverviewQueryParams>,
    PortfolioOverviewServiceState(portfolio_service): PortfolioOverviewServiceState,
    UsersServiceState(user_service): UsersServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
) -> Result<Json<GetPortfolioOverviewViewModel>, ApiError> {
    let default_asset = match query_params.default_asset_id {
        Some(id) => AssetIdDto(id),
        None => AssetIdDto(
            user_service
                .get_default_asset(user_id)
                .await?
                .ok_or_else(|| ApiError::Conflict("User has no base currency set".to_string()))?,
        ),
    };

    let overview = portfolio_service
        .get_portfolio_overview(default_asset, user_id, None, Some(asset_id))
        .await?;

    let account_ids = overview
        .portfolios
        .iter()
        .map(|x| match x {
            PortfolioOverviewType::Asset(a) => a.account_id,
            PortfolioOverviewType::Cash(c) => c.account_id,
        })
        .collect::<HashSet<Uuid>>();

    let asset_ids = overview
        .portfolios
        .iter()
        .map(|x| match x {
            PortfolioOverviewType::Asset(a) => a.asset_id,
            PortfolioOverviewType::Cash(c) => c.asset_id,
        })
        .collect::<HashSet<i32>>();

    let (assets, accounts) = tokio::try_join!(
        asset_service.get_assets(asset_ids),
        accounts_service.get_accounts(account_ids),
    )?;

    let response = GetPortfolioOverviewViewModel {
        portfolios: overview.into(),
        lookup_tables: HoldingsMetadataLookupTables {
            accounts: accounts.into_iter().map_into().collect(),
            assets: assets.into_iter().map_into().collect(),
        },
    };

    Ok(response.into())
}
