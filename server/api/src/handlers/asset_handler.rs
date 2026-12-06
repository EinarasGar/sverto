use std::collections::{HashMap, HashSet};

use axum::{extract::Path, Json};
use business::dtos::{
    assets::{asset_id_dto::AssetIdDto, asset_pair_ids_dto::AssetPairIdsDto},
    net_worth::range_dto::RangeDto,
    paging_dto::PagingDto,
};
use business::service_collection::asset_service::AssetsService;
use uuid::Uuid;

use crate::view_models::assets::get_asset_types::GetAssetTypesResponseViewModel;
use crate::{
    auth::AuthenticatedUser,
    errors::ApiError,
    extractors::ValidatedQuery,
    states::{AssetRatesServiceState, AssetsServiceState},
    view_models::errors::GetResponses,
    view_models::{
        assets::{
            base_models::{
                asset_id::RequiredAssetId,
                asset_metadata::{AssetMetadataViewModel, AssetPairInfoViewModel},
                asset_pair_metadata::AssetPairMetadataViewModel,
                asset_type::IdentifiableAssetTypeViewModel,
                asset_type_id::RequiredAssetTypeId,
                lookup::AssetLookupTables,
                rate::AssetRateViewModel,
                shared_asset_pair_metadata::SharedAssetPairMetadataViewModel,
            },
            get_asset::GetAssetResponseViewModel,
            get_asset_pair::GetAssetPairResponseViewModel,
            get_asset_pair_rates::{
                GetAssetPairRatesRequestParams, GetAssetPairRatesResponseViewModel,
            },
            get_assets::{GetAssetsLineResponseViewModel, GetAssetsRequestParams},
            get_converted_asset_pair::GetConvertedAssetPairResponseViewModel,
        },
        base_models::search::AssetsPage,
    },
};

/// Search assets
///
/// Query to search shared assets. Returns a page of results.
/// If no query parameters are provided, returns results sorted by most popular.
/// The equivalent search endpoint for the user assets is not provided, as user
/// assets can be retrieved in full due to it being a small subset.
#[utoipa::path(
    get,
    path = "/api/assets",
    tag = "Assets",
    params(GetAssetsRequestParams),
    responses(
        (status = 200, description = "Assets retrieved successfully.", body = AssetsPage),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn search_assets(
    AuthenticatedUser { user_id, .. }: AuthenticatedUser,
    ValidatedQuery(query_params): ValidatedQuery<GetAssetsRequestParams>,
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<Json<AssetsPage>, ApiError> {
    let paging_dto = PagingDto {
        start: query_params.start,
        count: query_params.count,
    };

    let page = assets_service
        .search_assets(
            user_id,
            paging_dto,
            query_params.query.clone(),
            query_params.asset_type,
        )
        .await?;

    let mut map: HashMap<i32, IdentifiableAssetTypeViewModel> = HashMap::new();
    for x in &page.results {
        map.entry(x.asset_type.id)
            .or_insert_with(|| IdentifiableAssetTypeViewModel {
                name: x.asset_type.name.clone(),
                id: RequiredAssetTypeId(x.asset_type.id),
            });
    }
    let metadata: Vec<IdentifiableAssetTypeViewModel> = map.into_values().collect();

    let asset_view_models: Vec<GetAssetsLineResponseViewModel> = page
        .results
        .into_iter()
        .map(GetAssetsLineResponseViewModel::from)
        .collect();

    let ret = AssetsPage {
        results: asset_view_models,
        total_results: page.total_results,
        lookup_tables: AssetLookupTables {
            asset_types: metadata,
        },
    };
    Ok(ret.into())
}

/// Get asset
///
/// Gets a shared asset.
#[utoipa::path(
    get,
    path = "/api/assets/{asset_id}",
    tag = "Assets",
    params(
        ("asset_id" = i32, Path, description = "Id of the shared asset to retrieve.")
    ),
    responses(
        (status = 200, description = "Asset retrieved successfully.", body = GetAssetResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = %id))]
pub async fn get_asset(
    AuthenticatedUser { user_id, .. }: AuthenticatedUser,
    Path(id): Path<i32>,
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<Json<GetAssetResponseViewModel>, ApiError> {
    let ret = fetch_asset_response(&assets_service, user_id, id).await?;
    Ok(ret.into())
}

pub(crate) async fn fetch_asset_response(
    assets_service: &AssetsService,
    user_id: Uuid,
    id: i32,
) -> Result<GetAssetResponseViewModel, ApiError> {
    let asset_dto = assets_service
        .get_asset_with_metadata(user_id, id)
        .await
        .map_err(ApiError::from_anyhow)?;

    let base_asset_id: Option<i32> = asset_dto.base_asset_id.map(|x| x.0);
    let pair_ids: Vec<i32> = asset_dto
        .pairs
        .as_ref()
        .map(|p| p.iter().map(|x| x.0).collect())
        .unwrap_or_default();

    let mut all_ids: HashSet<i32> = pair_ids.iter().copied().collect();
    if let Some(base_asset_id) = base_asset_id {
        all_ids.insert(base_asset_id);
    }

    let fetched_assets = if !all_ids.is_empty() {
        assets_service.get_assets(all_ids).await?
    } else {
        vec![]
    };

    let asset_map: std::collections::HashMap<i32, _> =
        fetched_assets.into_iter().map(|a| (a.id.0, a)).collect();

    let pair_infos: Vec<AssetPairInfoViewModel> = pair_ids
        .iter()
        .filter_map(|id| {
            asset_map.get(id).map(|a| AssetPairInfoViewModel {
                asset_id: RequiredAssetId(a.id.0),
                ticker: a.ticker.clone(),
                name: a.name.clone(),
            })
        })
        .collect();

    let base_asset_info =
        base_asset_id
            .and_then(|id| asset_map.get(&id))
            .map(|a| AssetPairInfoViewModel {
                asset_id: RequiredAssetId(a.id.0),
                ticker: a.ticker.clone(),
                name: a.name.clone(),
            });

    Ok(GetAssetResponseViewModel {
        metadata: AssetMetadataViewModel {
            base_asset: base_asset_info,
            pairs: pair_infos,
            exchange: asset_dto.asset.exchange.clone(),
        },
        asset: asset_dto.asset.into(),
    })
}

/// Get asset pair
///
/// Gets asset pair and its metadata.
#[utoipa::path(
    get,
    path = "/api/assets/{asset_id}/{reference_id}",
    tag = "Assets",
    params(
        ("asset_id" = i32, Path, description = "Id of the shared asset to retrieve."),
        ("reference_id" = i32, Path, description = "Id of the reference asset.")
    ),
    responses(
        (status = 200, description = "Asset pair retrieved successfully.", body = GetAssetPairResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = %id, reference_id = %reference_id))]
pub async fn get_asset_pair(
    AuthenticatedUser { user_id, .. }: AuthenticatedUser,
    Path((id, reference_id)): Path<(i32, i32)>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetAssetPairResponseViewModel>, ApiError> {
    assets_service
        .check_assets_access(user_id, vec![id, reference_id])
        .await
        .map_err(ApiError::from_anyhow)?;
    let (pair_dtos, latest_rate, shared_metadata) = tokio::try_join!(
        assets_service.get_asset_pair(id, reference_id),
        asset_rates_service.get_pair_latest_direct(AssetPairIdsDto::new(
            AssetIdDto(id),
            AssetIdDto(reference_id)
        )),
        assets_service.get_shared_asset_pair_metadata(id, reference_id)
    )?;

    let ret = GetAssetPairResponseViewModel {
        main_asset: pair_dtos.0.into(),
        reference_asset: pair_dtos.1.into(),
        metadata: SharedAssetPairMetadataViewModel {
            common_metadata: latest_rate.map(|rate| AssetPairMetadataViewModel {
                latest_rate: rate.rate,
                last_updated: rate.date,
            }),
            volume: shared_metadata.map(|x| x.volume),
        },
    };

    Ok(ret.into())
}

/// Get asset pair rates
///
/// Gets asset pair rates based on provided query params
#[utoipa::path(
    get,
    path = "/api/assets/{asset_id}/{reference_id}/rates",
    tag = "Assets",
    params(
        ("asset_id" = i32, Path, description = "Id of the shared asset to retrieve."),
        ("reference_id" = i32, Path, description = "Id of the reference asset."),
        GetAssetPairRatesRequestParams
    ),
    responses(
        (status = 200, description = "Asset pair rates retrieved successfully.", body = GetAssetPairRatesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )

)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = %id, reference_id = %reference_id))]
pub async fn get_asset_pair_rates(
    AuthenticatedUser { user_id, .. }: AuthenticatedUser,
    Path((id, reference_id)): Path<(i32, i32)>,
    ValidatedQuery(query_params): ValidatedQuery<GetAssetPairRatesRequestParams>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetAssetPairRatesResponseViewModel>, ApiError> {
    assets_service
        .check_assets_access(user_id, vec![id, reference_id])
        .await
        .map_err(ApiError::from_anyhow)?;
    let range = RangeDto::StringBased(query_params.range.clone());
    let rates = asset_rates_service
        .get_market_pair_rates_by_range(
            AssetPairIdsDto::new(AssetIdDto(id), AssetIdDto(reference_id)),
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

/// Get converted asset pair (derived)
///
/// Returns the asset's latest price in the reference currency, derived by hopping through
/// the asset's base pair. Calling this endpoint means the result is a computed conversion,
/// not an exact stored rate.
#[utoipa::path(
    get,
    path = "/api/assets/{asset_id}/{reference_id}/converted",
    tag = "Assets",
    responses(
        (status = 200, description = "Derived asset pair rate retrieved successfully.", body = GetConvertedAssetPairResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = %id, reference_id = %reference_id))]
pub async fn get_asset_pair_converted(
    AuthenticatedUser { user_id, .. }: AuthenticatedUser,
    Path((id, reference_id)): Path<(i32, i32)>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetConvertedAssetPairResponseViewModel>, ApiError> {
    assets_service
        .check_assets_access(user_id, vec![id, reference_id])
        .await
        .map_err(ApiError::from_anyhow)?;
    let latest = asset_rates_service
        .get_pair_latest_converted(AssetIdDto(id), AssetIdDto(reference_id))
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
    path = "/api/assets/{asset_id}/{reference_id}/converted/rates",
    tag = "Assets",
    params(
        ("range" = String, Query, description = "Time range for the rates (e.g. 1m, 3m, 1y)."),
    ),
    responses(
        (status = 200, description = "Derived asset pair rates series retrieved successfully.", body = GetAssetPairRatesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, asset_id = %id, reference_id = %reference_id))]
pub async fn get_asset_pair_converted_rates(
    AuthenticatedUser { user_id, .. }: AuthenticatedUser,
    Path((id, reference_id)): Path<(i32, i32)>,
    ValidatedQuery(query_params): ValidatedQuery<GetAssetPairRatesRequestParams>,
    AssetsServiceState(assets_service): AssetsServiceState,
    AssetRatesServiceState(asset_rates_service): AssetRatesServiceState,
) -> Result<Json<GetAssetPairRatesResponseViewModel>, ApiError> {
    assets_service
        .check_assets_access(user_id, vec![id, reference_id])
        .await
        .map_err(ApiError::from_anyhow)?;
    let range = RangeDto::StringBased(query_params.range.clone());
    let rates = asset_rates_service
        .get_market_pair_rates_by_range_converted(
            AssetPairIdsDto::new(AssetIdDto(id), AssetIdDto(reference_id)),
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

/// Get asset types
///
/// Retrieves all available asset types
#[utoipa::path(
    get,
    path = "/api/assets/types",
    tag = "Assets",
    responses(
        (status = 200, description = "List of available asset types.", body = GetAssetTypesResponseViewModel),
        GetResponses
    ),
    security(
        ("auth_token" = [])
    )
)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn get_asset_types(
    AssetsServiceState(assets_service): AssetsServiceState,
) -> Result<Json<GetAssetTypesResponseViewModel>, ApiError> {
    let dtos = assets_service.get_asset_types().await?;
    let ret = GetAssetTypesResponseViewModel {
        asset_types: dtos.into_iter().map(Into::into).collect(),
    };
    Ok(ret.into())
}
