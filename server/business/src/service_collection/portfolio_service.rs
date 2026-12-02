use std::collections::HashSet;

#[mockall_double::double]
use dal::database_context::MyraDb;
use uuid::Uuid;

use crate::dtos::asset_rate_dto::AssetRateDto;
use crate::dtos::assets::asset_id_dto::AssetIdDto;
use crate::dtos::net_worth::portfolio_history_filter_dto::PortfolioHistoryFilterDto;
use crate::dtos::net_worth::range_dto::RangeDto;
use crate::dynamic_enums::account_types::AccountTypes;
use crate::entities::net_worth::net_wroth_history::NetWorthHistory;
use crate::entities::range::{Range, RangeError};

use super::asset_rates_service::AssetRatesService;
use super::entries_service::EntriesService;

pub struct PortfolioService {
    _db_context: MyraDb,
    entries_service: EntriesService,
    asset_rates_service: AssetRatesService,
}

impl PortfolioService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        Self {
            _db_context: providers.db.clone(),
            entries_service: EntriesService::new(providers),
            asset_rates_service: AssetRatesService::new(providers),
        }
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, filter = ?filter))]
    pub async fn get_full_portfolio_history(
        &self,
        user_id: Uuid,
        reference_asset: AssetIdDto,
        range_dto: RangeDto,
        filter: PortfolioHistoryFilterDto,
    ) -> anyhow::Result<Vec<AssetRateDto>> {
        let excluded_account_types = if filter.exclude_liabilities {
            AccountTypes::liability_ids()?
        } else {
            vec![]
        };
        let range = match range_dto.clone().try_into() {
            Ok(r) => r,
            Err(RangeError::StartDateNotSpecified) => {
                let oldest_date = self
                    .entries_service
                    .get_oldest_entry_date(
                        user_id,
                        filter.account_id,
                        filter.asset_id,
                        excluded_account_types.clone(),
                        filter.excluded_account_ids.clone(),
                    )
                    .await?;
                match oldest_date {
                    Some(date) => Range::try_from_with_time(range_dto.clone(), date)?,
                    None => return Ok(vec![]),
                }
            }
            Err(err) => return Err(err.into()),
        };

        let mut net_worth_history = NetWorthHistory::new(reference_asset.clone(), range);

        let scoped_sums = self
            .entries_service
            .get_entries_interval_sums(
                user_id,
                range,
                filter.account_id,
                filter.asset_id,
                excluded_account_types,
                filter.excluded_account_ids,
                filter.account_id.is_none(),
            )
            .await?;

        net_worth_history.add_entries(scoped_sums);

        if !net_worth_history.entries_exist() {
            return Ok(vec![]);
        }

        let asset_first_occurances = net_worth_history.get_asset_first_occurance_dates();
        let held_assets: HashSet<AssetIdDto> = asset_first_occurances.keys().cloned().collect();
        let (asset_rate_queues, current_rates) = tokio::try_join!(
            self.asset_rates_service.get_assets_rates_default_from_date(
                reference_asset.clone(),
                asset_first_occurances,
                range.interval(),
            ),
            self.asset_rates_service
                .get_pairs_latest_converted(held_assets, reference_asset),
        )?;

        net_worth_history.add_asset_rates(asset_rate_queues);
        net_worth_history.add_current_rates(current_rates);

        let history = net_worth_history.calculate_networth_history();

        Ok(history)
    }
}
