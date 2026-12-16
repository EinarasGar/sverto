use connectors::models::ProviderInstrument;
use dal::models::asset_models::AssetRefModel;
use std::collections::HashMap;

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

/// The user's own asset for a broker instrument market data does not list, e.g. after a delisting.
#[derive(Debug, PartialEq, Eq)]
pub(crate) struct Placeholder {
    pub name: String,
    pub ticker: String,
    pub isin: String,
    pub currency_id: i32,
}

/// A symbol alone could belong to another company, so a placeholder needs a valid ISIN.
pub(crate) fn placeholder_for(
    instrument: &ProviderInstrument,
    currencies: &HashMap<String, i32>,
) -> Option<Placeholder> {
    let isin = instrument.isin.as_deref()?.trim().to_uppercase();
    if isin.len() != 12 || !isin.chars().all(|c| c.is_ascii_alphanumeric()) {
        return None;
    }
    let currency_id = *currencies.get(instrument.currency.as_deref()?)?;
    let name = instrument
        .name
        .as_deref()
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .unwrap_or(&instrument.symbol);
    Some(Placeholder {
        name: name.to_string(),
        ticker: instrument.symbol.clone(),
        isin,
        currency_id,
    })
}

pub(crate) fn existing_placeholder(
    placeholder: &Placeholder,
    candidates: &[AssetRefModel],
) -> Option<i32> {
    candidates
        .iter()
        .filter(|candidate| candidate.exchange.is_none())
        .filter(|candidate| candidate.base_pair_id == Some(placeholder.currency_id))
        .filter(|candidate| {
            candidate
                .isin
                .as_deref()
                .is_some_and(|carried| carried.eq_ignore_ascii_case(&placeholder.isin))
        })
        .map(|candidate| candidate.id)
        .min()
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
            name: None,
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

    fn delisted() -> ProviderInstrument {
        ProviderInstrument {
            isin: Some("us0000000001".to_string()),
            name: Some("Acme Corp".to_string()),
            ..instrument("ACME", &["NASDAQ", "NYSE"], "USD")
        }
    }

    fn currencies() -> HashMap<String, i32> {
        [("USD".to_string(), USD), ("EUR".to_string(), EUR)].into()
    }

    fn placeholder_asset(id: i32, isin: &str, currency: i32) -> AssetRefModel {
        AssetRefModel {
            id,
            ticker: "ACME".to_string(),
            exchange: None,
            base_ticker: None,
            asset_name: "Acme Corp".to_string(),
            isin: Some(isin.to_string()),
            asset_type: 2,
            base_pair_id: Some(currency),
        }
    }

    #[test]
    fn a_delisted_instrument_gets_a_placeholder_named_by_the_provider() {
        assert_eq!(
            placeholder_for(&delisted(), &currencies()),
            Some(Placeholder {
                name: "Acme Corp".to_string(),
                ticker: "ACME".to_string(),
                isin: "US0000000001".to_string(),
                currency_id: USD,
            })
        );
    }

    #[test]
    fn without_a_name_the_symbol_names_the_placeholder() {
        let unnamed = ProviderInstrument {
            name: Some("  ".to_string()),
            ..delisted()
        };
        assert_eq!(
            placeholder_for(&unnamed, &currencies()).unwrap().name,
            "ACME"
        );
    }

    #[test]
    fn no_placeholder_without_a_valid_isin_or_a_known_currency() {
        let no_isin = ProviderInstrument {
            isin: None,
            ..delisted()
        };
        let bad_isin = ProviderInstrument {
            isin: Some("ACME".to_string()),
            ..delisted()
        };
        let unknown_currency = ProviderInstrument {
            currency: Some("XYZ".to_string()),
            ..delisted()
        };
        for instrument in [no_isin, bad_isin, unknown_currency] {
            assert_eq!(placeholder_for(&instrument, &currencies()), None);
        }
    }

    #[test]
    fn an_earlier_placeholder_is_reused_but_not_a_listing_or_another_currency() {
        let wanted = placeholder_for(&delisted(), &currencies()).unwrap();
        let listed = AssetRefModel {
            exchange: Some("NASDAQ".to_string()),
            ..placeholder_asset(5, "US0000000001", USD)
        };
        let in_euros = placeholder_asset(6, "US0000000001", EUR);
        assert_eq!(
            existing_placeholder(&wanted, &[listed.clone(), in_euros.clone()]),
            None
        );
        let earlier = placeholder_asset(7, "us0000000001", USD);
        assert_eq!(
            existing_placeholder(&wanted, &[listed, in_euros, earlier]),
            Some(7)
        );
    }

    #[test]
    fn a_placeholder_is_picked_once_other_exchanges_are_accepted() {
        let candidates = [placeholder_asset(7, "US0000000001", USD)];
        let pick = pick_listing(&delisted(), USD, &candidates).unwrap();
        assert_eq!(pick.asset_id, 7);
        assert!(
            !pick.on_provider_exchange,
            "only the last search may accept it"
        );
    }
}
