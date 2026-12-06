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

use business::service_collection::asset_rates_service::{market_pair, AssetRatesService};
use dal::market_data_client::PairRequest;

const RESERVE_CURRENCIES: [&str; 5] = ["USD", "EUR", "GBP", "JPY", "CHF"];

pub(crate) async fn collect_market_pairs(
    rates_svc: &AssetRatesService,
    has_rates: bool,
) -> anyhow::Result<Vec<(i32, PairRequest)>> {
    let mut pairs = rates_svc.list_held_pair_details(has_rates).await?;
    pairs.extend(
        rates_svc
            .list_currency_cross_pairs(
                RESERVE_CURRENCIES.iter().map(|s| s.to_string()).collect(),
                has_rates,
            )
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
