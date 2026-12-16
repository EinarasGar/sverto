pub mod generate_chat_titles;
pub mod refresh_assets;
pub mod refresh_oauth_tokens;
pub mod seed_asset_history;
pub mod sync_connectors;

pub use generate_chat_titles::GenerateChatTitlesJob;
pub use refresh_assets::RefreshAssetsJob;
pub use refresh_oauth_tokens::RefreshOauthTokensJob;
pub use seed_asset_history::SeedAssetHistoryJob;
pub use sync_connectors::SyncConnectorsJob;

use business::dynamic_enums::{asset_types::AssetTypes, DynamicEnum};
use business::service_collection::asset_rates_service::{market_pair, AssetRatesService};
use dal::enums::asset_types::DatabaseAssetTypes;
use dal::market_data_client::PairRequest;
use dal::models::asset_models::HeldAssetPairDetailModel;

const RESERVE_CURRENCIES: [&str; 5] = ["USD", "EUR", "GBP", "JPY", "CHF"];

pub(crate) async fn collect_market_pairs(
    rates_svc: &AssetRatesService,
    has_rates: bool,
) -> anyhow::Result<Vec<(i32, PairRequest)>> {
    let mut pairs = rates_svc.list_held_pair_details(has_rates).await?;
    // An asset quoted outside the reserve currencies (a TSX stock in CAD) is valued through its
    // currency's rates against them.
    let currency_type = AssetTypes::try_into_dynamic_enum(DatabaseAssetTypes::Currency)?;
    let other_held = rates_svc.list_held_pair_details(!has_rates).await?;
    let currencies = cross_pair_currencies(pairs.iter().chain(&other_held), currency_type);
    pairs.extend(
        rates_svc
            .list_currency_cross_pairs(currencies, has_rates)
            .await?,
    );
    pairs.sort_by_key(|p| p.pair_id);
    pairs.dedup_by_key(|p| p.pair_id);
    let mut market_pairs = Vec::with_capacity(pairs.len());
    for pair in pairs {
        match market_pair(
            pair.asset_symbol.as_deref(),
            &pair.asset_ticker,
            pair.asset_type,
            &pair.base_ticker,
            pair.base_asset_type,
        )? {
            Some(request) => market_pairs.push((pair.pair_id, request)),
            None => tracing::debug!(
                pair_id = pair.pair_id,
                ticker = %pair.asset_ticker,
                "held pair has no market data symbol, not priced"
            ),
        }
    }
    Ok(market_pairs)
}

fn cross_pair_currencies<'a>(
    held: impl IntoIterator<Item = &'a HeldAssetPairDetailModel>,
    currency_type: i32,
) -> Vec<String> {
    let mut currencies: Vec<String> = RESERVE_CURRENCIES.iter().map(|s| s.to_string()).collect();
    for pair in held {
        if pair.base_asset_type == currency_type {
            currencies.push(pair.base_ticker.clone());
        }
        if pair.asset_type == currency_type {
            currencies.push(pair.asset_ticker.clone());
        }
    }
    currencies.sort();
    currencies.dedup();
    currencies
}

#[cfg(test)]
mod tests {
    use super::*;

    const CURRENCY: i32 = 1;
    const STOCK: i32 = 2;

    fn held(ticker: &str, asset_type: i32, base: &str, base_type: i32) -> HeldAssetPairDetailModel {
        HeldAssetPairDetailModel {
            pair_id: 1,
            asset_symbol: None,
            asset_ticker: ticker.to_string(),
            base_ticker: base.to_string(),
            asset_type,
            base_asset_type: base_type,
        }
    }

    #[test]
    fn quote_currencies_of_held_assets_join_the_reserve_currencies() {
        let pairs = [
            held("ABC", STOCK, "CAD", CURRENCY),
            held("SEK", CURRENCY, "EUR", CURRENCY),
            held("VWRP", STOCK, "GBP", CURRENCY),
            held("ODD", STOCK, "VWRP", STOCK),
        ];
        assert_eq!(
            cross_pair_currencies(&pairs, CURRENCY),
            ["CAD", "CHF", "EUR", "GBP", "JPY", "SEK", "USD"]
        );
    }

    #[test]
    fn with_nothing_held_only_reserve_currencies_are_paired() {
        assert_eq!(
            cross_pair_currencies(&[], CURRENCY),
            ["CHF", "EUR", "GBP", "JPY", "USD"]
        );
    }
}
