use connectors::models::ProviderInstrument;
use dal::models::asset_models::AssetRefModel;

pub(crate) struct ListingPick {
    pub asset_id: i32,
    pub on_provider_exchange: bool,
}

pub(crate) fn pick_listing(
    instrument: &ProviderInstrument,
    currency_id: i32,
    candidates: &[AssetRefModel],
) -> Option<ListingPick> {
    let named =
        |candidate: &&AssetRefModel| candidate.ticker.eq_ignore_ascii_case(&instrument.symbol);
    let on_provider_exchange = |candidate: &&AssetRefModel| {
        candidate.exchange.as_deref().is_some_and(|listed_on| {
            instrument
                .exchanges
                .iter()
                .any(|exchange| exchange == listed_on)
        })
    };
    let isin_name = isin_listing_name(instrument, candidates);
    // A listing stored without an ISIN is trusted only on the provider's own exchange, where
    // the symbol or the name of the listing carrying the ISIN can't belong to another company.
    let pool: Vec<&AssetRefModel> = candidates
        .iter()
        .filter(|candidate| candidate.base_pair_id == Some(currency_id))
        .filter(
            |candidate| match (instrument.isin.as_deref(), candidate.isin.as_deref()) {
                (Some(isin), Some(carried)) => carried.eq_ignore_ascii_case(isin),
                (Some(_), None) => {
                    on_provider_exchange(candidate)
                        && (named(candidate) || isin_name == Some(candidate.asset_name.as_str()))
                }
                (None, _) => {
                    named(candidate)
                        && (instrument.exchanges.is_empty() || on_provider_exchange(candidate))
                }
            },
        )
        .collect();
    let on_exchange: Vec<&AssetRefModel> =
        pool.iter().copied().filter(on_provider_exchange).collect();
    let (narrowed, on_provider_exchange) = if on_exchange.is_empty() {
        (pool, instrument.exchanges.is_empty())
    } else {
        (on_exchange, true)
    };
    let asset = match narrowed.as_slice() {
        [only] => *only,
        several => match several
            .iter()
            .copied()
            .filter(named)
            .collect::<Vec<_>>()
            .as_slice()
        {
            [only] => *only,
            _ => return None,
        },
    };
    Some(ListingPick {
        asset_id: asset.id,
        on_provider_exchange,
    })
}

pub(crate) fn isin_listing_name<'a>(
    instrument: &ProviderInstrument,
    candidates: &'a [AssetRefModel],
) -> Option<&'a str> {
    let isin = instrument.isin.as_deref()?;
    candidates
        .iter()
        .find(|candidate| {
            candidate
                .isin
                .as_deref()
                .is_some_and(|carried| carried.eq_ignore_ascii_case(isin))
        })
        .map(|candidate| candidate.asset_name.as_str())
}

#[cfg(test)]
mod tests {
    use super::*;

    const EUR: i32 = 1;
    const GBP: i32 = 2;
    const USD: i32 = 3;
    const ALL_WORLD: &str = "IE00BK5BQT80";

    fn listing(id: i32, listed: &str, currency: i32) -> AssetRefModel {
        let (ticker, exchange) = listed.split_once('.').unwrap();
        AssetRefModel {
            id,
            ticker: ticker.to_string(),
            exchange: Some(exchange.to_string()),
            base_ticker: None,
            asset_name: "Vanguard FTSE All-World UCITS ETF USD Accumulation".to_string(),
            isin: Some(ALL_WORLD.to_string()),
            asset_type: 5,
            base_pair_id: Some(currency),
        }
    }

    fn all_world_listings() -> Vec<AssetRefModel> {
        vec![
            listing(10, "VWRA.LSE", USD),
            listing(11, "VWRP.LSE", GBP),
            listing(12, "VWCE.XETRA", EUR),
            listing(13, "VWCE.MIL", EUR),
            listing(14, "VWCE.AMS", EUR),
        ]
    }

    fn instrument(symbol: &str, exchanges: &[&str], currency: &str) -> ProviderInstrument {
        ProviderInstrument {
            isin: Some(ALL_WORLD.to_string()),
            currency: Some(currency.to_string()),
            symbol: symbol.to_string(),
            exchanges: exchanges.iter().map(|e| e.to_string()).collect(),
        }
    }

    #[test]
    fn one_isin_on_one_exchange_is_told_apart_by_currency() {
        let bought_in_pounds = instrument("VWRP", &["LSE"], "GBP");
        let pick = pick_listing(&bought_in_pounds, GBP, &all_world_listings()).unwrap();
        assert_eq!(pick.asset_id, 11);
    }

    #[test]
    fn one_isin_in_one_currency_is_told_apart_by_exchange() {
        let bought_on_xetra = instrument("VWCE", &["XETRA"], "EUR");
        let pick = pick_listing(&bought_on_xetra, EUR, &all_world_listings()).unwrap();
        assert_eq!(pick.asset_id, 12);
    }

    #[test]
    fn a_listing_found_by_symbol_beats_one_found_by_isin_elsewhere() {
        let candidates = vec![
            listing(20, "VWCE.STU", EUR),
            AssetRefModel {
                isin: None,
                ..listing(21, "VWCE.XETRA", EUR)
            },
        ];
        let bought_on_xetra = instrument("VWCE", &["XETRA"], "EUR");
        let pick = pick_listing(&bought_on_xetra, EUR, &candidates).unwrap();
        assert_eq!(pick.asset_id, 21);
        assert!(pick.on_provider_exchange);
    }

    #[test]
    fn a_listing_without_isin_elsewhere_is_never_picked() {
        let sanofi_in_paris = AssetRefModel {
            asset_name: "Sanofi".to_string(),
            isin: None,
            ..listing(30, "SAN.PAR", EUR)
        };
        let santander_in_madrid = ProviderInstrument {
            isin: Some("ES0113900J37".to_string()),
            ..instrument("SAN", &["BME"], "EUR")
        };
        assert!(pick_listing(&santander_in_madrid, EUR, &[sanofi_in_paris]).is_none());
    }
}
