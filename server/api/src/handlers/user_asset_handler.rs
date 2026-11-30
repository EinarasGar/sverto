use crate::view_models::assets::{
    add_asset_pair::{AddAssetPairRequestViewModel, AddAssetPairResponseViewModel},
    base_models::{
        asset_type::IdentifiableAssetTypeViewModel, asset_type_id::RequiredAssetTypeId,
        lookup::AssetLookupTables,
    },
    delete_asset_pair_rates::DeleteAssetPairRatesParams,
    get_asset_pair_rates::GetAssetPairRatesRequestParams,
    get_converted_asset_pair::GetConvertedAssetPairResponseViewModel,
    get_user_assets::GetUserAssetsResponseViewModel,
};
use axum::{extract::Path, Json};
use business::dtos::{
    add_custom_asset_dto::AddCustomAssetDto,
    asset_pair_rate_insert_dto::AssetPairRateInsertDto,
    assets::{
        asset_id_dto::AssetIdDto, asset_pair_ids_dto::AssetPairIdsDto,
        update_asset_dto::UpdateAssetDto,
    },
    net_worth::range_dto::RangeDto,
    paging_dto::PagingDto,
};
use serde::Deserialize;

#[derive(Deserialize)]
pub(crate) struct AssetIdPath {
    asset_id: i32,
}

#[derive(Deserialize)]
pub(crate) struct AssetPairPath {
    asset_id: i32,
    reference_id: i32,
}

use crate::{
    auth::AuthenticatedUserId,
    converters::transaction_dtos_to_page,
    errors::{auth::AuthError, ApiError},
    extractors::{ValidatedJson, ValidatedQuery},
    states::{
        AccountsServiceState, AssetRatesServiceState, AssetsServiceState, CategoryServiceState,
        TransactionManagementServiceState,
    },
    view_models::assets::base_models::exchange_name::ExchangeName,
    view_models::assets::{
        add_asset::{AddAssetRequestViewModel, AddAssetResponseViewModel},
        add_asset_pair_rates::{
            AddAssetPairRatesRequestViewModel, AddAssetPairRatesResponseViewModel,
        },
        base_models::{
            asset::{AssetViewModel, IdentifiableAssetViewModel},
            asset_id::RequiredAssetId,
            asset_pair_metadata::AssetPairMetadataViewModel,
            rate::AssetRateViewModel,
            user_asset_pair_metadata::UserAssetPairMetadataViewModel,
        },
        get_asset::GetAssetResponseViewModel,
        get_asset_pair_rates::GetAssetPairRatesResponseViewModel,
        get_assets::GetAssetsLineResponseViewModel,
        get_user_asset_pair::GetUserAssetPairResponseViewModel,
        update_asset::{UpdateAssetRequestViewModel, UpdateAssetResponseViewModel},
        update_asset_pair::{UpdateAssetPairRequestViewModel, UpdateAssetPairResponseViewModel},
    },
    view_models::base_models::search::{AccountTransactionsPage, AssetTransactionsQuery},
    view_models::errors::{CreateResponses, DeleteResponses, GetResponses, UpdateResponses},
};

/// Get user asset
///
/// Gets an custom asset added by user
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets/{asset_id}",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "Id of the user for which asset belongs to."),
        ("asset_id" = i32, Path, description = "Id of the user asset to retrieve."),
    ),
    responses(
        (status = 200, description = "User asset retrieved successfully.", body = GetAssetResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = id))]
pub async fn get_user_asset(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id: id }): Path<AssetIdPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<Json<GetAssetResponseViewModel>, ApiError> {
    let is_owned = assets_service.validate_asset_ownership(user_id, id).await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let ret = super::asset_handler::fetch_asset_response(&assets_service, user_id, id).await?;
    Ok(ret.into())
}

/// Get user asset pair
///
/// Gets metadata about user asset pair
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "Id of the user for which asset belongs to."),
        ("asset_id" = i32, Path, description = "Id of the user asset to retrieve."),
        ("reference_id" = i32, Path, description = "Id of the reference asset."),
    ),
    responses(
        (status = 200, description = "User asset pair retrieved successfully.", body = GetUserAssetPairResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn get_user_asset_pair(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetUserAssetPairResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }
    assets_service
        .check_assets_access(user_id, vec![pair2])
        .await
        .map_err(ApiError::from_anyhow)?;

    let pair_id = assets_service.get_asset_pair_id(pair1, pair2).await?;

    let (pair_dtos, latest_rate, user_metadata) = tokio::try_join!(
        assets_service.get_asset_pair(pair1, pair2),
        asset_rates_service
            .get_pair_latest_direct(AssetPairIdsDto::new(AssetIdDto(pair1), AssetIdDto(pair2))),
        assets_service.get_asset_pair_user_metadata(pair_id)
    )?;

    let ret = GetUserAssetPairResponseViewModel {
        main_asset: pair_dtos.0.into(),
        reference_asset: pair_dtos.1.into(),
        metadata: latest_rate.map(|rate| AssetPairMetadataViewModel {
            latest_rate: rate.rate,
            last_updated: rate.date,
        }),
        user_metadata: user_metadata.map(|exchange| UserAssetPairMetadataViewModel {
            exchange: ExchangeName::from_trusted(exchange),
        }),
    };

    Ok(ret.into())
}

/// Get user asset pair rates
///
/// Gets user asset pair rates based on provided query params
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}/rates",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "Id of the user for which asset belongs to."),
        ("asset_id" = i32, Path, description = "Id of the user asset to retrieve."),
        ("reference_id" = i32, Path, description = "Id of the reference asset."),
        GetAssetPairRatesRequestParams
    ),
    responses(
        (status = 200, description = "User asset pair rates retrieved successfully.", body = GetAssetPairRatesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn get_user_asset_pair_rates(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    ValidatedQuery(query_params): ValidatedQuery<GetAssetPairRatesRequestParams>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetAssetPairRatesResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let range = RangeDto::StringBased(query_params.range.clone());
    let rates = asset_rates_service
        .get_pairs_by_range_direct(
            AssetPairIdsDto::new(AssetIdDto(pair1), AssetIdDto(pair2)),
            range,
        )
        .await?;

    let ret_rates: Vec<AssetRateViewModel> = rates.into_iter().map(Into::into).collect();

    let ret = GetAssetPairRatesResponseViewModel {
        rates: ret_rates,
        range: query_params.range.clone(),
    };

    Ok(ret.into())
}

/// Update user asset
///
/// Update already existing user defined asset.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/assets/{asset_id}",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which to add the asset to."),
        ("asset_id" = i32, Path, description = "User asset to update."),
    ),
    request_body (
        content = UpdateAssetRequestViewModel,
    ),
    responses(
        (status = 200, description = "User asset updated successfully.", body = UpdateAssetResponseViewModel),
        UpdateResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = asset_id))]
pub async fn put_custom_asset(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id }): Path<AssetIdPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
    ValidatedJson(params): ValidatedJson<UpdateAssetRequestViewModel>,
) -> Result<Json<UpdateAssetResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, asset_id)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let update_dto = UpdateAssetDto {
        asset_id,
        ticker: params.asset.ticker.as_str().to_owned(),
        name: params.asset.name.as_str().to_owned(),
        asset_type: params.asset.asset_type.0,
        base_pair_id: params.base_asset_id.0,
        user_id,
    };

    assets_service.update_asset(update_dto).await?;

    let ret = UpdateAssetResponseViewModel {
        asset: params.asset,
        base_asset_id: params.base_asset_id,
    };

    Ok(ret.into())
}

/// Update user asset pair metadata
///
/// Change the metadata related to user asset pair.
/// As user asset pair is not uniquely identifiable we do not need a POST to create it.
/// It is created by default as you add rates, and this endpoint serves as a way to add or update metadata.
#[utoipa::path(
    put,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}/usermetadata",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which to add the asset to."),
        ("asset_id" = i32, Path, description = "User asset to update."),
        ("reference_id" = i32, Path, description = "User asset to update."),
    ),
    request_body (
        content = UpdateAssetPairRequestViewModel,
    ),
    responses(
        (status = 200, description = "User asset pair updated successfully.", body = UpdateAssetPairResponseViewModel),
        UpdateResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn put_custom_asset_pair(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
    ValidatedJson(params): ValidatedJson<UpdateAssetPairRequestViewModel>,
) -> Result<Json<UpdateAssetPairResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let pair_id = assets_service.get_asset_pair_id(pair1, pair2).await?;
    assets_service
        .upsert_asset_pair_user_metadata(pair_id, params.metadata.exchange.as_str().to_owned())
        .await?;

    let ret = UpdateAssetPairResponseViewModel {
        metadata: params.metadata,
    };

    Ok(ret.into())
}

/// Add user asset
///
/// Adds a user defined asset.
#[utoipa::path(
    post,
    path = "/api/users/{user_id}/assets",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which to add the asset to."),
    ),
    request_body (
        content = AddAssetRequestViewModel,
    ),
    responses(
        (status = 201, description = "User asset created successfully.", body = AddAssetResponseViewModel),
        CreateResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn post_custom_asset(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AssetsServiceState(assets_service): AssetsServiceState,
    ValidatedJson(params): ValidatedJson<AddAssetRequestViewModel>,
) -> Result<Json<AddAssetResponseViewModel>, ApiError> {
    let asset_dto = AddCustomAssetDto {
        ticker: params.asset.ticker.as_str().to_owned(),
        name: params.asset.name.as_str().to_owned(),
        asset_type: params.asset.asset_type.0,
        base_pair_id: params.base_asset_id.0,
        user_id,
    };

    let new_asset = assets_service.add_custom_asset(asset_dto).await?;

    let ret = AddAssetResponseViewModel {
        asset: IdentifiableAssetViewModel {
            asset_id: RequiredAssetId(new_asset.asset_id),
            asset: AssetViewModel {
                ticker: params.asset.ticker,
                name: params.asset.name,
                asset_type: params.asset.asset_type,
            },
        },
        base_asset_id: params.base_asset_id,
    };

    Ok(ret.into())
}

/// Add user asset pair rates
///
/// Adds a list of user asset pair rates. The list may contain one or many elements.
/// If the rate already exists, error will be returned.
#[utoipa::path(
    post,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}/rates",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the asset belongs to."),
        ("asset_id" = i32, Path, description = "The Id of the user asset."),
        ("reference_id" = i32, Path, description = "The Id of the reference asset."),
    ),
    request_body (
        content = AddAssetPairRatesRequestViewModel,
    ),
    responses(
        (status = 201, description = "Asset pair rates created successfully.", body = AddAssetPairRatesResponseViewModel),
        CreateResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn post_custom_asset_rates(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
    ValidatedJson(params): ValidatedJson<AddAssetPairRatesRequestViewModel>,
) -> Result<Json<AddAssetPairRatesResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let pair_id = assets_service.get_asset_pair_id(pair1, pair2).await?;

    let rate_inserts: Vec<AssetPairRateInsertDto> = params
        .rates
        .iter()
        .map(|r| AssetPairRateInsertDto {
            pair_id,
            rate: r.rate.as_decimal(),
            date: r.date,
        })
        .collect();

    asset_rates_service.insert_pair_many(rate_inserts).await?;

    let ret = AddAssetPairRatesResponseViewModel {
        rates: params.rates,
    };

    Ok(ret.into())
}

/// Delete user asset pair rates
///
/// Request with no parameters deletes all rates related to a user asset and its pair.
/// If the parameters are specified, it deletes only the subset of it.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}/rates",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the asset belongs to."),
        ("asset_id" = i32, Path, description = "The Id of the user asset."),
        ("reference_id" = i32, Path, description = "The Id of the reference asset."),
        DeleteAssetPairRatesParams
    ),
    responses(
        (status = 200, description = "All asset pair rates deleted successfully."),
        DeleteResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn delete_asset_pair_rates(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    ValidatedQuery(query_params): ValidatedQuery<DeleteAssetPairRatesParams>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<(), ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let pair_id = assets_service.get_asset_pair_id(pair1, pair2).await?;
    asset_rates_service
        .delete_rates_in_range(
            pair_id,
            query_params.start_timestamp,
            query_params.end_timestamp,
        )
        .await?;

    Ok(())
}

/// Delete user asset pair
///
/// Deletes user asset pair and its associated metadata.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the asset belongs to."),
        ("asset_id" = i32, Path, description = "The Id of the user asset."),
        ("reference_id" = i32, Path, description = "The Id of the reference asset."),
    ),
    responses(
        (status = 200, description = "Asset pair deleted successfully."),
        DeleteResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn delete_asset_pair(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<(), ApiError> {
    assets_service
        .delete_asset_pair(user_id, pair1, pair2)
        .await?;
    Ok(())
}

/// Delete user asset
///
/// Deletes manually added user asset along with all the related information about it.
/// Return an error if the asset is in use or other assets are dependent on it as base.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/assets/{asset_id}",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "User id for which the asset belongs to."),
        ("asset_id" = i32, Path, description = "The Id of the asset to be deleted."),
    ),
    responses(
        (status = 200, description = "Asset deleted successfully."),
        DeleteResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = asset_id))]
pub async fn delete_asset(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id }): Path<AssetIdPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<(), ApiError> {
    assets_service.delete_asset(user_id, asset_id).await?;
    Ok(())
}

/// List user assets
///
/// Gets all custom assets created by the user. Returns unpaginated results with lookup tables.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "Id of the user whose assets to list."),
    ),
    responses(
        (status = 200, description = "User assets retrieved successfully.", body = GetUserAssetsResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn get_user_assets(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<Json<GetUserAssetsResponseViewModel>, ApiError> {
    let assets = assets_service.get_all_user_assets(user_id).await?;

    let mut map: std::collections::HashMap<i32, IdentifiableAssetTypeViewModel> =
        std::collections::HashMap::new();
    for x in &assets {
        map.entry(x.asset_type.id)
            .or_insert_with(|| IdentifiableAssetTypeViewModel {
                name: x.asset_type.name.clone(),
                id: RequiredAssetTypeId(x.asset_type.id),
            });
    }
    let metadata: Vec<IdentifiableAssetTypeViewModel> = map.into_values().collect();

    let asset_view_models: Vec<GetAssetsLineResponseViewModel> = assets
        .into_iter()
        .map(|x| GetAssetsLineResponseViewModel { asset: x.into() })
        .collect();

    let ret = GetUserAssetsResponseViewModel {
        results: asset_view_models,
        lookup_tables: AssetLookupTables {
            asset_types: metadata,
        },
    };

    Ok(ret.into())
}

/// Add user asset pair
///
/// Adds a new reference pair to an existing user asset.
#[utoipa::path(
    post,
    path = "/api/users/{user_id}/assets/{asset_id}/pairs",
    tag = "User Assets",
    params(
        ("user_id" = Uuid, Path, description = "Id of the user who owns the asset."),
        ("asset_id" = i32, Path, description = "Id of the user asset."),
    ),
    request_body (
        content = AddAssetPairRequestViewModel,
    ),
    responses(
        (status = 201, description = "Asset pair created successfully.", body = AddAssetPairResponseViewModel),
        CreateResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = asset_id))]
pub async fn post_asset_pair(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id }): Path<AssetIdPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
    ValidatedJson(params): ValidatedJson<AddAssetPairRequestViewModel>,
) -> Result<Json<AddAssetPairResponseViewModel>, ApiError> {
    assets_service
        .add_asset_pair(user_id, asset_id, params.reference_id.0)
        .await?;

    let ret = AddAssetPairResponseViewModel {
        main_asset_id: RequiredAssetId(asset_id),
        reference_asset_id: params.reference_id,
        metadata: None,
        user_metadata: None,
    };
    Ok(ret.into())
}

/// Get converted asset pair (derived)
///
/// Returns the asset's latest price in the reference currency, derived by hopping through
/// the asset's base pair. Calling this endpoint means the result is a computed conversion,
/// not an exact stored rate.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}/converted",
    tag = "User Assets",
    responses(
        (status = 200, description = "Derived user asset pair rate retrieved successfully.", body = GetConvertedAssetPairResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn get_user_asset_pair_converted(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetConvertedAssetPairResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let latest = asset_rates_service
        .get_pair_latest_converted(AssetIdDto(pair1), AssetIdDto(pair2))
        .await?;

    let ret = GetConvertedAssetPairResponseViewModel {
        metadata: latest.map(|rate| AssetPairMetadataViewModel {
            latest_rate: rate.rate,
            last_updated: rate.date,
        }),
    };

    Ok(ret.into())
}

/// Get converted asset pair rates series (derived)
///
/// Returns the asset's price series in the reference currency, derived by hopping through
/// the asset's base pair. Each historical point is converted at the pair's own rate for that date.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets/{asset_id}/{reference_id}/converted/rates",
    tag = "User Assets",
    params(
        ("range" = String, Query, description = "Time range for the rates (e.g. 1m, 3m, 1y)."),
    ),
    responses(
        (status = 200, description = "Derived user asset pair rates series retrieved successfully.", body = GetAssetPairRatesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = pair1, reference_id = pair2))]
pub async fn get_user_asset_pair_converted_rates(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetPairPath {
        asset_id: pair1,
        reference_id: pair2,
    }): Path<AssetPairPath>,
    ValidatedQuery(query_params): ValidatedQuery<GetAssetPairRatesRequestParams>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetAssetPairRatesResponseViewModel>, ApiError> {
    let is_owned = assets_service
        .validate_asset_ownership(user_id, pair1)
        .await?;
    if !is_owned {
        return Err(AuthError::Unauthorized.into());
    }

    let range = RangeDto::StringBased(query_params.range.clone());
    let rates = asset_rates_service
        .get_market_pair_rates_by_range_converted(
            AssetPairIdsDto::new(AssetIdDto(pair1), AssetIdDto(pair2)),
            range,
        )
        .await?;

    let ret_rates: Vec<AssetRateViewModel> = rates.into_iter().map(Into::into).collect();

    let ret = GetAssetPairRatesResponseViewModel {
        rates: ret_rates,
        range: query_params.range.clone(),
    };

    Ok(ret.into())
}

/// Get Asset Transactions
///
/// Returns paginated transactions involving an asset across all accounts: transactions with an entry in the asset, and dividends it paid.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/assets/{asset_id}/transactions",
    tag = "Transactions",
    responses(
        (status = 200, description = "Asset transactions retrieved successfully.", body = AccountTransactionsPage),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "User id"),
        ("asset_id" = i32, Path, description = "Asset id"),
        AssetTransactionsQuery
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = %asset_id))]
pub async fn get_asset_transactions(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(AssetIdPath { asset_id }): Path<AssetIdPath>,
    ValidatedQuery(query_params): ValidatedQuery<AssetTransactionsQuery>,
    AssetsServiceState(asset_service): AssetsServiceState,
    TransactionManagementServiceState(transaction_service): TransactionManagementServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    CategoryServiceState(category_service): CategoryServiceState,
) -> Result<Json<AccountTransactionsPage>, ApiError> {
    let paging_dto = PagingDto {
        start: query_params.start,
        count: query_params.count,
    };

    let dtos = transaction_service
        .search_transactions(
            user_id,
            paging_dto,
            None,
            Some(asset_id),
            query_params.exclude_liabilities,
        )
        .await?;

    Ok(
        transaction_dtos_to_page(dtos, &asset_service, &accounts_service, &category_service)
            .await?
            .into(),
    )
}
