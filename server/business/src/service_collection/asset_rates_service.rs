use std::collections::{HashMap, HashSet, VecDeque};

#[mockall_double::double]
use dal::database_context::MyraDb;
use dal::enums::asset_types::DatabaseAssetTypes;
use dal::market_data_client::{MarketDataClient, PairBaseType, PairRequest};
use dal::{
    models::asset_models::{
        AssetPair, AssetPairRate, AssetPairRateDate, AssetPairRateOption, AssetRate,
        HeldAssetPairDetailModel, PairSymbolInfo,
    },
    queries::asset_queries::{self, get_asset_pairs_rates_with_conversions},
    query_params::get_rates_params::{GetRatesParams, GetRatesSeachType, GetRatesTimeParams},
};
use mockall::automock;
use rust_decimal_macros::dec;
use time::Duration;

use crate::dtos::conflict_error_dto::BusinessConflictError;
use crate::dtos::{
    asset_id_date_dto::AssetIdDateDto, asset_pair_date_dto::AssetPairDateDto,
    asset_pair_rate_dto::AssetPairRateDto, asset_pair_rate_insert_dto::AssetPairRateInsertDto,
    asset_rate_dto::AssetRateDto, assets::asset_id_dto::AssetIdDto,
    assets::asset_pair_ids_dto::AssetPairIdsDto, net_worth::range_dto::RangeDto,
};
use crate::dynamic_enums::{asset_types::AssetTypes, DynamicEnum, DynamicEnumError};
use crate::entities::market_data;
use crate::entities::range::{Range, RangeError};

use time::OffsetDateTime;

pub struct AssetRatesService {
    db: MyraDb,
}

#[automock]
impl AssetRatesService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        Self {
            db: providers.db.clone(),
        }
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_pair_latest_direct(
        &self,
        pair: AssetPairIdsDto,
    ) -> anyhow::Result<Option<AssetRateDto>> {
        let params = GetRatesParams {
            search_type: GetRatesSeachType::ByPair(pair.pair1.0, pair.pair2.0),
            limit: Some(1),
            ..Default::default()
        };

        let query = asset_queries::get_rates(params);
        let ret = self.db.fetch_optional::<AssetRate>(query).await?;
        Ok(ret.map(Into::into))
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_pairs_latest_converted(
        &self,
        asset_ids: HashSet<AssetIdDto>,
        reference_asset_id: AssetIdDto,
    ) -> anyhow::Result<HashMap<AssetPairIdsDto, AssetRateDto>> {
        if asset_ids.is_empty() {
            return Ok(HashMap::new());
        }

        let self_referencing_id_found = asset_ids.contains(&reference_asset_id);

        let mut result = HashMap::new();

        let pairs: HashSet<AssetPairIdsDto> = asset_ids
            .into_iter()
            .filter(|x| x != &reference_asset_id)
            .map(|x| AssetPairIdsDto::new(x, reference_asset_id.clone()))
            .collect();

        let query = asset_queries::get_latest_asset_pair_rates(
            pairs.iter().map(|x| x.clone().into()).collect(),
            None,
        );

        let rates = self.db.fetch_all::<AssetPairRate>(query).await?;

        let fallbacked_rates: Vec<AssetPairRate> = rates
            .iter()
            .filter(|x| x.pair2 != reference_asset_id.0)
            .cloned()
            .collect();

        let bases_query = asset_queries::get_latest_asset_pair_rates(
            fallbacked_rates
                .iter()
                .map(|x| AssetPair {
                    pair1: x.pair2,
                    pair2: reference_asset_id.0,
                })
                .collect(),
            None,
        );

        let base_rates = self.db.fetch_all::<AssetPairRate>(bases_query).await?;

        for rate in rates {
            if rate.pair2 != reference_asset_id.0 {
                let base_rate = base_rates.iter().find(|x| x.pair1 == rate.pair2);
                if let Some(base_rate) = base_rate {
                    result.insert(
                        AssetPairIdsDto::new(AssetIdDto(rate.pair1), reference_asset_id.clone()),
                        AssetRateDto {
                            rate: rate.rate * base_rate.rate,
                            date: rate.recorded_at,
                        },
                    );
                }
            } else {
                result.insert(
                    AssetPairIdsDto::new(AssetIdDto(rate.pair1), AssetIdDto(rate.pair2)),
                    AssetRateDto {
                        rate: rate.rate,
                        date: rate.recorded_at,
                    },
                );
            }
        }

        if self_referencing_id_found {
            result.insert(
                AssetPairIdsDto::new(reference_asset_id.clone(), reference_asset_id.clone()),
                AssetRateDto {
                    rate: dec!(1),
                    date: time::OffsetDateTime::now_utc(),
                },
            );
        }

        Ok(result)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_pair_latest_converted(
        &self,
        asset_id: AssetIdDto,
        reference_asset_id: AssetIdDto,
    ) -> anyhow::Result<Option<AssetRateDto>> {
        if asset_id == reference_asset_id {
            return Ok(Some(AssetRateDto {
                rate: dec!(1),
                date: OffsetDateTime::now_utc(),
            }));
        }
        let mut asset_ids = HashSet::new();
        asset_ids.insert(asset_id);
        let rates = self
            .get_pairs_latest_converted(asset_ids, reference_asset_id)
            .await?;
        Ok(rates.into_iter().next().map(|(_, v)| v))
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_market_pair_rates_by_range_converted(
        &self,
        pair: AssetPairIdsDto,
        range_dto: RangeDto,
    ) -> anyhow::Result<Vec<AssetRateDto>> {
        let asset_id = pair.pair1.clone();
        let reference_id = pair.pair2.clone();
        if asset_id == reference_id {
            return Ok(vec![]);
        }

        let (start_date, interval) = match Range::try_from(range_dto) {
            Ok(range) => (range.start_time(), range.interval()),
            Err(RangeError::StartDateNotSpecified) => (
                OffsetDateTime::now_utc() - Duration::days(365 * 30),
                Duration::weeks(1),
            ),
            Err(err) => return Err(err.into()),
        };

        let assets = HashMap::from([(asset_id.clone(), start_date)]);
        let mut map = self
            .get_assets_rates_default_from_date(reference_id.clone(), assets, interval)
            .await?;

        if let Some(direct) = map.remove(&AssetPairIdsDto::new(
            asset_id.clone(),
            reference_id.clone(),
        )) {
            return Ok(direct.into_iter().collect());
        }

        let Some(primary_key) = map.keys().find(|k| k.pair1 == asset_id).cloned() else {
            return Ok(vec![]);
        };
        let base_id = primary_key.pair2.clone();
        let primary = map.remove(&primary_key).unwrap_or_default();
        let secondary: Vec<AssetRateDto> = map
            .remove(&AssetPairIdsDto::new(base_id, reference_id))
            .map(|v| v.into_iter().collect())
            .unwrap_or_default();
        if secondary.is_empty() {
            return Ok(vec![]);
        }

        let mut si = 0usize;
        let mut result = Vec::with_capacity(primary.len());
        for p in primary {
            while si + 1 < secondary.len() && secondary[si + 1].date <= p.date {
                si += 1;
            }
            result.push(AssetRateDto {
                date: p.date,
                rate: p.rate * secondary[si].rate,
            });
        }
        Ok(result)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_pairs_by_range_direct(
        &self,
        pair: AssetPairIdsDto,
        range_dto: RangeDto,
    ) -> anyhow::Result<Vec<AssetRateDto>> {
        let start_end = match Range::try_from(range_dto) {
            Ok(range) => Some(GetRatesTimeParams {
                start_date: range.start_time(),
                end_date: range.end_time(),
            }),
            Err(RangeError::StartDateNotSpecified) => None,
            Err(err) => return Err(err.into()),
        };

        let params = GetRatesParams {
            search_type: GetRatesSeachType::ByPair(pair.pair1.0, pair.pair2.0),
            start_end,
            ..Default::default()
        };

        let query = asset_queries::get_rates(params);
        let ret = self.db.fetch_all::<AssetRate>(query).await?;

        let mut result: Vec<AssetRateDto> = ret.into_iter().map(|x| x.into()).collect();
        result.reverse();

        Ok(result)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_market_pair_rates_by_range(
        &self,
        pair: AssetPairIdsDto,
        range_dto: RangeDto,
    ) -> anyhow::Result<Vec<AssetRateDto>> {
        self.ensure_pair_fresh(pair.clone()).await;
        self.get_pairs_by_range_direct(pair, range_dto).await
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_assets_rates_default_from_date(
        &self,
        default_asset_id: AssetIdDto,
        assets: HashMap<AssetIdDto, OffsetDateTime>,
        interval: Duration,
    ) -> anyhow::Result<HashMap<AssetPairIdsDto, VecDeque<AssetRateDto>>> {
        let mut result: HashMap<AssetPairIdsDto, VecDeque<AssetRateDto>> = HashMap::new();

        let assets: HashMap<i32, OffsetDateTime> =
            assets.into_iter().map(|(k, v)| (k.0, v)).collect();

        let query = get_asset_pairs_rates_with_conversions(default_asset_id.0, assets, interval);
        let ret = self.db.fetch_all::<AssetPairRateDate>(query).await?;

        for pair in ret {
            result
                .entry(AssetPairIdsDto::new(
                    AssetIdDto(pair.pair1),
                    AssetIdDto(pair.pair2),
                ))
                .or_default()
                .push_back(AssetRateDto {
                    rate: pair.avg_rate,
                    date: pair.binned_date,
                })
        }

        Ok(result)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn insert_pair_single(&self, rate: AssetPairRateInsertDto) -> anyhow::Result<()> {
        self.insert_pair_many(vec![rate]).await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn insert_pair_many(&self, rates: Vec<AssetPairRateInsertDto>) -> anyhow::Result<()> {
        if rates.is_empty() {
            return Ok(());
        }

        let command =
            asset_queries::copy_in_pair_rates(rates.into_iter().map(|x| x.into()).collect());
        self.db.copy_in(command).await.map_err(|e| {
            if e.as_database_error()
                .is_some_and(|d| d.is_unique_violation())
            {
                anyhow::Error::new(BusinessConflictError {
                    message: "A rate for this date already exists.".to_string(),
                })
            } else {
                anyhow::Error::new(e)
            }
        })?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all)]
    async fn ensure_pair_fresh(&self, pair: AssetPairIdsDto) {
        if let Err(err) = self.try_ensure_pair_fresh(pair).await {
            tracing::warn!(
                error = ?err,
                error.type = "market_data_passthrough",
                "market data passthrough failed, serving existing data"
            );
        }
    }

    async fn try_ensure_pair_fresh(&self, pair: AssetPairIdsDto) -> anyhow::Result<()> {
        let info_query = asset_queries::get_pair_market_symbol_info(pair.pair1.0, pair.pair2.0);
        let Some(info) = self.db.fetch_optional::<PairSymbolInfo>(info_query).await? else {
            return Ok(());
        };

        let newest = self
            .get_pair_latest_direct(pair.clone())
            .await?
            .map(|r| r.date);

        let from =
            match market_data::plan_fetch(newest, OffsetDateTime::now_utc(), Duration::hours(24)) {
                market_data::FetchPlan::Fresh => return Ok(()),
                market_data::FetchPlan::Full => None,
                market_data::FetchPlan::Since(ts) => Some(ts),
            };

        let Some(request) = market_pair(
            info.symbol1.as_deref(),
            &info.ticker1,
            info.asset_type1,
            &info.ticker2,
            info.asset_type2,
        )?
        else {
            return Ok(());
        };

        let entries = MarketDataClient::new()
            .get_history(std::slice::from_ref(&request), from)
            .await
            .map_err(|e| anyhow::anyhow!("market data history fetch failed: {}", e))?;

        let Some(entry) = entries
            .into_iter()
            .find(|e| e.base == request.base && e.quote == request.quote)
        else {
            return Ok(());
        };

        let inserts: Vec<AssetPairRateInsertDto> = entry
            .rates
            .into_iter()
            .filter(|r| from.is_none_or(|cutoff| r.recorded_at > cutoff))
            .map(|r| AssetPairRateInsertDto {
                pair_id: info.pair_id,
                rate: r.rate,
                date: r.recorded_at,
            })
            .collect();

        self.insert_pair_many(inserts).await?;

        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(pair_id))]
    pub async fn delete_rates_in_range(
        &self,
        pair_id: i32,
        start: OffsetDateTime,
        end: OffsetDateTime,
    ) -> anyhow::Result<()> {
        let query = asset_queries::delete_asset_pair_rates_in_range(pair_id, start, end);
        self.db.execute(query).await?;
        Ok(())
    }

    /// This method takes a list of asset pairs and dates
    /// It then queries the database to find prices for those pairs
    /// If the pair for the two provided ids is found, the price for it is returned
    /// if it is not foud, the price for base conversion is returned
    /// The number of elements returned is the same as the number of elements in the input list
    /// For elements where id is found but price is not, the Option for rate and date will be null
    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_pair_prices_by_dates(
        &self,
        pair_dates: Vec<AssetPairDateDto>,
    ) -> anyhow::Result<Vec<Option<AssetPairRateDto>>> {
        if pair_dates.is_empty() {
            return Ok(vec![]);
        }

        let query = asset_queries::get_pair_prices_by_dates(
            pair_dates.into_iter().map(|x| x.into()).collect(),
        );
        let ret = self.db.fetch_all::<AssetPairRateOption>(query).await?;

        Ok(ret
            .into_iter()
            .map(|x| {
                x.rate.map(|rate| AssetPairRateDto {
                    asset1_id: x.pair1,
                    asset2_id: x.pair2,
                    rate,
                    date: x.recorded_at.unwrap(),
                })
            })
            .collect())
    }

    /// This method takes in a list of asset id and date pairs plus reference asset id
    /// It then generates a list of asset pairs with the reference asset id
    /// It queries the database to get prices for those dates and that asset
    /// The first query that it runs returns prices for asset to direct conversio to refference
    /// plus prices with base pair if the direct conversion is not found
    /// Another query is performed if there are any prices returned that are not direct conversion
    /// to get the correct conversion price to reference asset
    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_pairs_by_dates_converted(
        &self,
        asset_id_dates: Vec<AssetIdDateDto>,
        reference_asset_id: AssetIdDto,
    ) -> anyhow::Result<Vec<Option<AssetPairRateDto>>> {
        if asset_id_dates.is_empty() {
            return Ok(vec![]);
        }

        let reference_asset_id = reference_asset_id.0;

        let initial_pair_dates: Vec<AssetPairDateDto> = asset_id_dates
            .into_iter()
            .map(|x| AssetPairDateDto {
                asset1_id: x.asset_id,
                asset2_id: reference_asset_id,
                date: x.date,
            })
            .collect();

        let prices = self.get_pair_prices_by_dates(initial_pair_dates).await?;

        // Find any prices returned that does not have reference asset mapping.
        let mut ref_pair_dates: Vec<AssetPairDateDto> = Vec::new();
        for price in prices.clone().into_iter().flatten() {
            if price.asset2_id != reference_asset_id {
                ref_pair_dates.push(AssetPairDateDto {
                    asset1_id: price.asset2_id,
                    asset2_id: reference_asset_id,
                    date: price.date,
                });
            }
        }

        let mut mapping_prices_queue: VecDeque<Option<AssetPairRateDto>> = VecDeque::new();
        if !ref_pair_dates.is_empty() {
            mapping_prices_queue = self
                .get_pair_prices_by_dates(ref_pair_dates)
                .await?
                .into_iter()
                .collect();
        }

        // Iterate over initial prices list in the same order, so that the reference queue is read in the correct squence
        let mut mapped_prices: Vec<Option<AssetPairRateDto>> = Vec::new();
        for price in prices {
            if let Some(price) = price {
                if price.asset2_id != reference_asset_id {
                    if let Some(Some(ref_rate)) = mapping_prices_queue.pop_front() {
                        mapped_prices.push(Some(AssetPairRateDto {
                            asset1_id: price.asset1_id,
                            asset2_id: reference_asset_id,
                            date: price.date,
                            rate: price.rate * ref_rate.rate,
                        }));
                    } else {
                        mapped_prices.push(None);
                    }
                } else {
                    mapped_prices.push(Some(price));
                }
            } else {
                mapped_prices.push(None);
            }
        }

        Ok(mapped_prices)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn list_held_pair_details(
        &self,
        has_rates: bool,
    ) -> anyhow::Result<Vec<HeldAssetPairDetailModel>> {
        let query = asset_queries::get_held_asset_pair_details(has_rates);
        Ok(self.db.fetch_all::<HeldAssetPairDetailModel>(query).await?)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn list_currency_cross_pairs(
        &self,
        tickers: Vec<String>,
        has_rates: bool,
    ) -> anyhow::Result<Vec<HeldAssetPairDetailModel>> {
        let query = asset_queries::get_currency_cross_pairs(
            tickers,
            has_rates,
            AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Currency)?,
        );
        Ok(self.db.fetch_all::<HeldAssetPairDetailModel>(query).await?)
    }
}

// Market data prices only pairs quoted in a currency, and an instrument only through the symbol
// its listing was stored with.
pub fn market_pair(
    symbol: Option<&str>,
    ticker: &str,
    asset_type: i32,
    quote_ticker: &str,
    quote_asset_type: i32,
) -> Result<Option<PairRequest>, DynamicEnumError> {
    if AssetTypes::try_from_dynamic_enum(quote_asset_type)? != DatabaseAssetTypes::Currency {
        return Ok(None);
    }
    let (base, base_type) = match AssetTypes::try_from_dynamic_enum(asset_type)? {
        DatabaseAssetTypes::Currency => (ticker, PairBaseType::Currency),
        _ => match symbol {
            Some(symbol) => (symbol, PairBaseType::Instrument),
            None => return Ok(None),
        },
    };
    Ok(Some(PairRequest {
        base: base.to_string(),
        base_type,
        quote: quote_ticker.to_string(),
    }))
}
