use std::collections::{HashMap, HashSet};

use dal::{
    enums::asset_types::DatabaseAssetTypes,
    market_data_client::{InstrumentEntry, InstrumentKind, MarketDataClient},
    models::{
        asset_models::{
            Asset, AssetBasePair, AssetId, AssetPair, AssetPairId, AssetPairSharedMetadata,
            AssetPairUserMetadata, AssetRaw, AssetRefModel, AssetWithMetadata, InsertListedAsset,
            ListedAssetModel, ListingVolume, VisibleAsset,
        },
        base::{Count, Exsists, TotalCount},
    },
    queries::asset_queries,
    query_params::{
        get_asset_refs_params::GetAssetRefsParams, get_assets_params::GetAssetsParams,
        search_visible_assets_params::SearchVisibleAssetsParams,
    },
};

#[mockall_double::double]
use dal::database_context::MyraDb;

use itertools::Itertools;
use mockall::automock;
use pgvector::Vector;
use uuid::Uuid;

use super::ai_embedding_service::AiEmbeddingService;
use crate::dynamic_enums::{asset_types::AssetTypes, DynamicEnum};

use crate::dtos::{
    self,
    add_custom_asset_dto::AddCustomAssetDto,
    asset_dto::AssetDto,
    asset_insert_dto::AssetInsertDto,
    asset_insert_result_dto::InsertAssetResultDto,
    asset_pair_insert_dto::AssetPairInsertDto,
    asset_ticker_pair_ids_dto::AssetTickerPairIdsDto,
    assets::{
        asset_dto, asset_search_result_dto::AssetSearchResultDto, full_asset_dto::FullAssetDto,
        shared_asset_pair_metadata_dto::SharedAssetPairMetadataDto,
        update_asset_dto::UpdateAssetDto,
    },
    conflict_error_dto::BusinessConflictError,
    not_found_error_dto::BusinessNotFoundError,
    page_of_results_dto::PageOfResultsDto,
    paging_dto::PagingDto,
};

pub struct AssetsService {
    db: MyraDb,
    embedding_service: AiEmbeddingService,
}

#[automock]
impl AssetsService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        Self {
            embedding_service: AiEmbeddingService::new(providers),
            db: providers.db.clone(),
        }
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, asset_id = %id))]
    pub async fn get_asset_with_metadata(
        &self,
        user_id: Uuid,
        id: i32,
    ) -> anyhow::Result<FullAssetDto> {
        let query =
            asset_queries::get_asset_with_metadata(GetAssetsParams::by_id(id).visible_to(user_id));
        let model = self
            .db
            .fetch_optional::<AssetWithMetadata>(query)
            .await?
            .ok_or_else(|| BusinessNotFoundError {
                message: "Asset not found.".to_string(),
            })?;
        Ok(model.into())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn search_assets(
        &self,
        user_id: Uuid,
        paging: PagingDto,
        query: Option<String>,
        asset_type: Option<i32>,
    ) -> anyhow::Result<PageOfResultsDto<asset_dto::AssetDto>> {
        let params = match query {
            Some(query) => {
                self.find_listings(user_id, &query, asset_type).await?;
                GetAssetsParams::by_query(query, paging.start, paging.count)
            }
            None => GetAssetsParams::all(paging.start, paging.count),
        };
        let query = asset_queries::get_asset_with_metadata(
            params.with_asset_type(asset_type).visible_to(user_id),
        );

        let counted_models = self.db.fetch_all::<TotalCount<Asset>>(query).await?;

        if let Some(first) = counted_models.first() {
            let total_results = first.total_results;
            let models: Vec<Asset> = counted_models.into_iter().map(|x| x.model).collect();
            let ret_vec: Vec<asset_dto::AssetDto> = models.into_iter().map(Into::into).collect();
            let page = PageOfResultsDto {
                results: ret_vec,
                total_results: total_results as i32,
            };
            Ok(page)
        } else {
            Ok(PageOfResultsDto {
                results: vec![],
                total_results: 0,
            })
        }
    }

    // A market data failure is only logged: callers go on to search the stored assets.
    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn find_listings(
        &self,
        user_id: Uuid,
        query: &str,
        asset_type: Option<i32>,
    ) -> anyhow::Result<()> {
        let currency_type = AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Currency)?;
        if query.trim().chars().count() < 2 || asset_type == Some(currency_type) {
            return Ok(());
        }
        match MarketDataClient::new().search(query).await {
            Ok(instruments) => self.store_listings(user_id, instruments).await,
            Err(error) => {
                tracing::warn!(
                    error = %error,
                    error.type = "market_data_search",
                    "market data search failed, searching stored assets only"
                );
                Ok(())
            }
        }
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn find_listings_or_fail(&self, user_id: Uuid, query: &str) -> anyhow::Result<()> {
        let instruments = MarketDataClient::new()
            .search(query)
            .await
            .map_err(|error| anyhow::anyhow!("market data search failed: {error}"))?;
        self.store_listings(user_id, instruments).await
    }

    async fn store_listings(
        &self,
        user_id: Uuid,
        mut instruments: Vec<InstrumentEntry>,
    ) -> anyhow::Result<()> {
        let mut seen = HashSet::new();
        instruments.retain(|instrument| seen.insert(instrument.symbol.clone()));
        if instruments.is_empty() {
            return Ok(());
        }
        let currency_type = AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Currency)?;
        let volumes: Vec<ListingVolume> = instruments
            .iter()
            .filter_map(|instrument| {
                Some(ListingVolume {
                    symbol: instrument.symbol.clone(),
                    volume: instrument.volume?.into(),
                })
            })
            .collect();
        let listings = instruments
            .into_iter()
            .map(|instrument| {
                let asset_type = match instrument.kind {
                    InstrumentKind::Stock => DatabaseAssetTypes::Stock,
                    InstrumentKind::Etf => DatabaseAssetTypes::Etf,
                    InstrumentKind::Fund => DatabaseAssetTypes::MutualFund,
                    InstrumentKind::Crypto => DatabaseAssetTypes::Crypto,
                };
                Ok(InsertListedAsset {
                    symbol: instrument.symbol,
                    ticker: instrument.ticker,
                    exchange: instrument.exchange,
                    asset_name: instrument.name,
                    asset_type: AssetTypes::try_into_dynamic_enum(asset_type)?,
                    isin: instrument.isin,
                    currency_ticker: instrument.currency,
                })
            })
            .collect::<anyhow::Result<Vec<_>>>()?;
        let stored = self
            .db
            .fetch_all::<ListedAssetModel>(asset_queries::insert_listed_assets(
                listings,
                currency_type,
            ))
            .await?;
        if !volumes.is_empty() {
            self.db
                .execute(asset_queries::upsert_listing_volumes(volumes))
                .await?;
        }
        for asset in stored {
            let embed_text = format!("Asset: {} | Ticker: {}", asset.asset_name, asset.ticker);
            self.embedding_service
                .enqueue_embed_asset(user_id, asset.id, embed_text)
                .await?;
        }
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, asset_id))]
    pub async fn is_visible_currency(&self, user_id: Uuid, asset_id: i32) -> anyhow::Result<bool> {
        let query = asset_queries::get_asset_refs(
            GetAssetRefsParams::by_ids(user_id, vec![asset_id]).with_asset_type(
                AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Currency)?,
            ),
        );
        let rows = self.db.fetch_all::<AssetRefModel>(query).await?;
        Ok(!rows.is_empty())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(pair1, pair2))]
    pub async fn get_asset_pair(
        &self,
        pair1: i32,
        pair2: i32,
    ) -> anyhow::Result<(
        dtos::assets::asset_dto::AssetDto,
        dtos::assets::asset_dto::AssetDto,
    )> {
        let query = asset_queries::get_asset_with_metadata(GetAssetsParams::by_pair(pair1, pair2));
        let models = self.db.fetch_all::<Asset>(query).await?;

        if models.len() != 2 {
            return Err(anyhow::anyhow!("Pair not found"));
        }

        let ret1: dtos::assets::asset_dto::AssetDto = models[1].clone().into();
        let ret2: dtos::assets::asset_dto::AssetDto = models[0].clone().into();
        Ok((ret1, ret2))
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_assets(&self, ids: HashSet<i32>) -> anyhow::Result<Vec<asset_dto::AssetDto>> {
        let query = asset_queries::get_asset_with_metadata(GetAssetsParams::by_ids(ids));
        let models = self.db.fetch_all::<Asset>(query).await?;
        let ret_vec: Vec<asset_dto::AssetDto> = models.into_iter().map(Into::into).collect();
        Ok(ret_vec)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn find_asset_refs(
        &self,
        user_id: Uuid,
        refs: Vec<String>,
    ) -> anyhow::Result<Vec<AssetRefModel>> {
        if refs.is_empty() {
            return Ok(vec![]);
        }
        let query = asset_queries::get_asset_refs(
            GetAssetRefsParams::by_tickers_symbols_isins_or_ids(user_id, refs, vec![]),
        );
        Ok(self.db.fetch_all::<AssetRefModel>(query).await?)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn find_assets_named(
        &self,
        user_id: Uuid,
        names: Vec<String>,
    ) -> anyhow::Result<Vec<AssetRefModel>> {
        if names.is_empty() {
            return Ok(vec![]);
        }
        let query = asset_queries::get_asset_refs(GetAssetRefsParams::by_names(user_id, names));
        Ok(self.db.fetch_all::<AssetRefModel>(query).await?)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn resolve_currency_tickers(
        &self,
        user_id: Uuid,
        tickers: HashSet<String>,
    ) -> anyhow::Result<HashMap<String, i32>> {
        if tickers.is_empty() {
            return Ok(HashMap::new());
        }
        let query = asset_queries::get_asset_refs(
            GetAssetRefsParams::by_tickers(user_id, tickers.into_iter().collect()).with_asset_type(
                AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Currency)?,
            ),
        );
        let rows = self.db.fetch_all::<AssetRefModel>(query).await?;
        Ok(rows.into_iter().map(|row| (row.ticker, row.id)).collect())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(pair1, pair2))]
    pub async fn get_shared_asset_pair_metadata(
        &self,
        pair1: i32,
        pair2: i32,
    ) -> anyhow::Result<Option<SharedAssetPairMetadataDto>> {
        let query = asset_queries::get_shared_asset_pair_metadata(vec![AssetPair { pair1, pair2 }]);
        let models = self
            .db
            .fetch_optional::<AssetPairSharedMetadata>(query)
            .await?;

        if let Some(model) = models {
            return Ok(Some(model.into()));
        } else {
            return Ok(None);
        }
    }

    #[tracing::instrument(level = "debug", skip_all, fields(asset_id = %id))]
    pub async fn get_asset(&self, id: i32) -> anyhow::Result<AssetDto> {
        let query = asset_queries::get_asset(id);
        let model = self.db.fetch_one::<Asset>(query).await?;

        Ok(model.into())
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_all_assets_ticker_and_pair_ids(
        &self,
    ) -> anyhow::Result<Vec<AssetTickerPairIdsDto>> {
        let query = asset_queries::get_assets_raw();
        let models = self.db.fetch_all::<AssetRaw>(query).await?;

        let ret_vec: Vec<AssetTickerPairIdsDto> =
            models.into_iter().map(|val| val.into()).collect();

        Ok(ret_vec)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn search_visible_assets(
        &self,
        user_id: Uuid,
        search: String,
        asset_type: Option<i32>,
        limit: u64,
    ) -> anyhow::Result<Vec<AssetSearchResultDto>> {
        let query = asset_queries::search_visible_assets(
            SearchVisibleAssetsParams::by_text(user_id, search, limit).with_asset_type(asset_type),
        );
        let models = self.db.fetch_all::<VisibleAsset>(query).await?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn search_visible_assets_by_embedding(
        &self,
        user_id: Uuid,
        embedding: Vector,
        asset_type: Option<i32>,
        excluded_ids: Vec<i32>,
        limit: u64,
    ) -> anyhow::Result<Vec<AssetSearchResultDto>> {
        let query = asset_queries::search_visible_assets(
            SearchVisibleAssetsParams::by_embedding(user_id, embedding, excluded_ids, limit)
                .with_asset_type(asset_type),
        );
        let models = self.db.fetch_all::<VisibleAsset>(query).await?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn get_all_user_assets(
        &self,
        user_id: Uuid,
    ) -> anyhow::Result<Vec<dtos::assets::asset_dto::AssetDto>> {
        let query = asset_queries::get_users_assets(user_id);
        let models = self.db.fetch_all::<Asset>(query).await?;
        let ret_vec: Vec<dtos::assets::asset_dto::AssetDto> =
            models.into_iter().map(Into::into).collect();
        Ok(ret_vec)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn check_assets_access(
        &self,
        user_id: Uuid,
        asset_ids: Vec<i32>,
    ) -> anyhow::Result<()> {
        let asset_ids: Vec<i32> = asset_ids.into_iter().unique().collect();
        let nums = asset_ids.len() as i64;
        let query = asset_queries::assets_count_by_ids_and_access(asset_ids, user_id);
        let models = self.db.fetch_one::<Count>(query).await?;
        if models.count != nums {
            return Err(BusinessNotFoundError {
                message: "Asset not found.".to_string(),
            }
            .into());
        }

        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(pair1, pair2))]
    pub async fn get_asset_pair_id(&self, pair1: i32, pair2: i32) -> anyhow::Result<i32> {
        let query = asset_queries::get_pair_id(pair1, pair2);
        let ret = self.db.fetch_one::<AssetPairId>(query).await?;
        Ok(ret.id)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn add_asset(&self, rate: AssetInsertDto) -> anyhow::Result<InsertAssetResultDto> {
        self.db.start_transaction().await?;
        let asset_id = self.insert_asset(rate.clone()).await?;
        let new_asset_pair_id = if let Some(base_pair_id) = rate.base_pair_id {
            let pair = AssetPairInsertDto {
                pair1: asset_id,
                pair2: base_pair_id,
            };
            Some(self.insert_asset_pair(pair).await?)
        } else {
            None
        };
        self.db.commit_transaction().await?;

        Ok(InsertAssetResultDto {
            new_asset_id: asset_id,
            new_asset_pair_id,
        })
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %asset_dto.user_id))]
    pub async fn add_custom_asset(&self, asset_dto: AddCustomAssetDto) -> anyhow::Result<AssetDto> {
        self.db.start_transaction().await?;
        let inserted = self.add_custom_asset_inner(asset_dto).await?;
        //TODO: We have most of the information, except for type string,
        //so in the future we could improve this by not doing a sperate query
        let ret = self.get_asset(inserted.new_asset_id).await?;
        self.db.commit_transaction().await?;
        Ok(ret)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, asset_id = %asset_id))]
    pub async fn validate_asset_ownership(
        &self,
        user_id: Uuid,
        asset_id: i32,
    ) -> anyhow::Result<bool> {
        let query = asset_queries::asset_exists_by_id_and_user_id(asset_id, user_id);
        let ret = self.db.fetch_one::<Exsists>(query).await?;
        Ok(ret.exists)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    async fn insert_asset(&self, asset_dto: AssetInsertDto) -> anyhow::Result<i32> {
        let query = asset_queries::insert_asset(asset_dto.clone().into());
        let asset_id = self.db.fetch_one::<AssetId>(query).await?;
        Ok(asset_id.id)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    async fn insert_asset_pair(&self, pair_dto: AssetPairInsertDto) -> anyhow::Result<i32> {
        let query = asset_queries::inser_pair(pair_dto.into());
        let asset_pair_id = self.db.fetch_one::<AssetPairId>(query).await.map_err(|e| {
            if e.as_database_error()
                .is_some_and(|d| d.is_unique_violation())
            {
                anyhow::Error::new(BusinessConflictError {
                    message: "This asset pair already exists.".to_string(),
                })
            } else {
                anyhow::Error::new(e)
            }
        })?;
        Ok(asset_pair_id.id)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, asset_id = %asset_id))]
    pub async fn add_asset_pair(
        &self,
        user_id: Uuid,
        asset_id: i32,
        reference_id: i32,
    ) -> anyhow::Result<i32> {
        let is_owned = self.validate_asset_ownership(user_id, asset_id).await?;
        if !is_owned {
            return Err(anyhow::anyhow!("Asset not owned by user"));
        }
        self.check_assets_access(user_id, vec![reference_id])
            .await?;
        let pair = AssetPairInsertDto {
            pair1: asset_id,
            pair2: reference_id,
        };
        self.insert_asset_pair(pair).await
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_assets_base_pairs(
        &self,
        ids: HashSet<i32>,
    ) -> anyhow::Result<std::collections::HashMap<i32, i32>> {
        let query = asset_queries::get_assets_base_pair_ids(ids);
        let asset_base_pair_ids = self.db.fetch_all::<AssetBasePair>(query).await?;
        let mut base_pairs_map = std::collections::HashMap::new();
        for asset_base_pair in asset_base_pair_ids {
            base_pairs_map.insert(asset_base_pair.id, asset_base_pair.base_pair_id);
        }
        Ok(base_pairs_map)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(asset_id = %dto.asset_id))]
    pub async fn update_asset(&self, dto: UpdateAssetDto) -> anyhow::Result<()> {
        self.check_assets_access(dto.user_id, vec![dto.base_pair_id])
            .await?;
        let existing = self.get_asset(dto.asset_id).await?;
        let name_or_ticker_changed = existing.name != dto.name || existing.ticker != dto.ticker;

        let name = dto.name.clone();
        let ticker = dto.ticker.clone();
        let asset_id = dto.asset_id;
        let user_id = dto.user_id;
        let query = asset_queries::update_asset(
            dto.asset_id,
            dto.name,
            dto.ticker,
            dto.asset_type,
            dto.base_pair_id,
            dto.user_id,
        );
        self.db.execute(query).await?;

        if name_or_ticker_changed {
            let embed_text = format!("Asset: {} | Ticker: {}", name, ticker);
            self.embedding_service
                .enqueue_embed_asset(user_id, asset_id, embed_text)
                .await?;
        }

        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(pair_id))]
    pub async fn get_asset_pair_user_metadata(
        &self,
        pair_id: i32,
    ) -> anyhow::Result<Option<String>> {
        let query = asset_queries::get_asset_pair_user_metadata(pair_id);
        let result = self
            .db
            .fetch_optional::<AssetPairUserMetadata>(query)
            .await?;
        Ok(result.and_then(|m| m.exchange))
    }

    #[tracing::instrument(level = "debug", skip_all, fields(pair_id))]
    pub async fn upsert_asset_pair_user_metadata(
        &self,
        pair_id: i32,
        exchange: String,
    ) -> anyhow::Result<()> {
        let query = asset_queries::upsert_asset_pair_user_metadata(pair_id, exchange);
        self.db.execute(query).await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, asset_id = %asset_id))]
    pub async fn delete_asset(&self, user_id: Uuid, asset_id: i32) -> anyhow::Result<()> {
        let is_owned = self.validate_asset_ownership(user_id, asset_id).await?;
        if !is_owned {
            return Err(anyhow::anyhow!("Asset not owned by user"));
        }

        self.db.start_transaction().await?;
        self.delete_asset_inner(user_id, asset_id).await?;
        self.db.commit_transaction().await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, pair1, pair2))]
    pub async fn delete_asset_pair(
        &self,
        user_id: Uuid,
        pair1: i32,
        pair2: i32,
    ) -> anyhow::Result<()> {
        let is_owned = self.validate_asset_ownership(user_id, pair1).await?;
        if !is_owned {
            return Err(anyhow::anyhow!("Asset not owned by user"));
        }

        let pair_id = self.get_asset_pair_id(pair1, pair2).await?;

        self.db.start_transaction().await?;

        let query = asset_queries::delete_asset_pair_rates_by_pair_id(pair_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_pair_user_metadata_by_pair_id(pair_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_pair_shared_metadata_by_pair_id(pair_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_pair_by_id(pair_id);
        self.db.execute(query).await?;

        self.db.commit_transaction().await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_asset_types(
        &self,
    ) -> anyhow::Result<Vec<dtos::assets::asset_type_dto::AssetTypeDto>> {
        let query = asset_queries::get_asset_types();
        let models = self
            .db
            .fetch_all::<dal::models::asset_models::AssetTypeModel>(query)
            .await?;
        let ret: Vec<dtos::assets::asset_type_dto::AssetTypeDto> = models
            .into_iter()
            .map(|m| dtos::assets::asset_type_dto::AssetTypeDto {
                id: m.id,
                name: m.asset_type_name,
            })
            .collect();
        Ok(ret)
    }
}

impl AssetsService {
    pub(crate) async fn delete_asset_inner(
        &self,
        user_id: Uuid,
        asset_id: i32,
    ) -> anyhow::Result<()> {
        let query = asset_queries::delete_asset_history_by_asset(asset_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_pair_user_metadata_by_asset(asset_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_pair_shared_metadata_by_asset(asset_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_pairs_by_asset(asset_id);
        self.db.execute(query).await?;

        let query = asset_queries::delete_asset_by_id_and_user(asset_id, user_id);
        self.db.execute(query).await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub(crate) async fn add_placeholder_asset(
        &self,
        user_id: Uuid,
        name: String,
        ticker: String,
        isin: String,
        base_pair_id: i32,
    ) -> anyhow::Result<i32> {
        let inserted = self
            .add_custom_asset_inner(AddCustomAssetDto {
                ticker,
                name,
                asset_type: AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Stock)?,
                base_pair_id,
                user_id,
            })
            .await?;
        let query = asset_queries::set_user_asset_isin(inserted.new_asset_id, user_id, isin);
        self.db.execute(query).await?;
        Ok(inserted.new_asset_id)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %asset_dto.user_id))]
    pub(crate) async fn add_custom_asset_inner(
        &self,
        asset_dto: AddCustomAssetDto,
    ) -> anyhow::Result<InsertAssetResultDto> {
        self.check_assets_access(asset_dto.user_id, vec![asset_dto.base_pair_id])
            .await?;
        let asset_id = self
            .insert_asset(AssetInsertDto {
                name: asset_dto.name.clone(),
                ticker: asset_dto.ticker.clone(),
                asset_type: asset_dto.asset_type,
                base_pair_id: Some(asset_dto.base_pair_id),
                user_id: Some(asset_dto.user_id),
            })
            .await?;
        let pair_id = self
            .insert_asset_pair(AssetPairInsertDto {
                pair1: asset_id,
                pair2: asset_dto.base_pair_id,
            })
            .await?;

        let embed_text = format!("Asset: {} | Ticker: {}", asset_dto.name, asset_dto.ticker);
        self.embedding_service
            .enqueue_embed_asset(asset_dto.user_id, asset_id, embed_text)
            .await?;

        Ok(InsertAssetResultDto {
            new_asset_id: asset_id,
            new_asset_pair_id: Some(pair_id),
        })
    }
}
