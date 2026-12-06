use std::collections::{HashMap, HashSet};

use crate::currency::quote_currency;
use crate::exchanges::exchange_label;
use crate::models::{Instrument, InstrumentKind, Listing};
use crate::upstream::{ChartMeta, SearchQuote, UpstreamClient, MAX_SPARK_SYMBOLS};

const MAX_SEARCH_RESULTS: u32 = 10;
const MAX_NAME_SEARCH_RESULTS: u32 = 20;
const MAX_FUND_NAMES: usize = 2;

pub async fn search(upstream: &UpstreamClient, query: &str) -> anyhow::Result<Vec<Instrument>> {
    let query = query.trim();
    if query.is_empty() {
        return Ok(vec![]);
    }
    let isin = as_isin(query);
    let mut quotes = upstream.search(query, MAX_SEARCH_RESULTS).await?;

    if isin.is_some() {
        let mut names: Vec<String> = Vec::new();
        let fund_names = quotes
            .iter()
            .filter(|quote| matches!(quote.quote_type.as_deref(), Some("ETF" | "MUTUALFUND")))
            .filter_map(|quote| quote.longname.as_deref());
        for name in fund_names {
            let name = name.trim().to_string();
            if !names.contains(&name) && names.len() < MAX_FUND_NAMES {
                names.push(name);
            }
        }
        for name in names {
            let siblings = match upstream.search(&name, MAX_NAME_SEARCH_RESULTS).await {
                Ok(siblings) => siblings,
                Err(error) => {
                    tracing::warn!(error = %error, name, "fund listings search failed");
                    continue;
                }
            };
            quotes.extend(siblings.into_iter().filter(|quote| {
                quote
                    .longname
                    .as_deref()
                    .is_some_and(|longname| longname.trim().eq_ignore_ascii_case(&name))
            }));
        }
    }

    let mut seen = HashSet::new();
    let listings: Vec<Listing> = quotes
        .into_iter()
        .filter_map(listing)
        .filter(|listing| seen.insert(listing.symbol.clone()))
        .take(MAX_SPARK_SYMBOLS)
        .collect();

    let symbols: Vec<String> = listings.iter().map(|l| l.symbol.clone()).collect();
    let metas: HashMap<String, ChartMeta> = upstream.spark(&symbols).await?.into_iter().collect();

    Ok(listings
        .into_iter()
        .filter_map(|listing| {
            let meta = metas.get(&listing.symbol)?;
            instrument(listing, meta, isin.clone())
        })
        .collect())
}

fn listing(quote: SearchQuote) -> Option<Listing> {
    if quote.symbol.is_empty() {
        return None;
    }
    let kind = match quote.quote_type.as_deref()? {
        "EQUITY" => InstrumentKind::Stock,
        "ETF" => InstrumentKind::Etf,
        "MUTUALFUND" => InstrumentKind::Fund,
        "CRYPTOCURRENCY" => InstrumentKind::Crypto,
        _ => return None,
    };
    if kind == InstrumentKind::Crypto {
        let coin = quote
            .symbol
            .rsplit_once('-')
            .map_or(quote.symbol.as_str(), |(coin, _)| coin);
        return Some(Listing {
            symbol: format!("{coin}-USD"),
            kind,
            exchange: None,
            name: None,
        });
    }
    Some(Listing {
        symbol: quote.symbol,
        kind,
        exchange: quote.exchange,
        name: quote
            .longname
            .or(quote.shortname)
            .map(|name| name.trim().to_string()),
    })
}

fn instrument(listing: Listing, meta: &ChartMeta, isin: Option<String>) -> Option<Instrument> {
    let currency = quote_currency(meta.currency.as_deref()?);
    let meta_name = meta
        .long_name
        .as_deref()
        .or(meta.short_name.as_deref())
        .map(str::trim);
    let (ticker, exchange, name) = if listing.kind == InstrumentKind::Crypto {
        if currency.iso != "USD" {
            return None;
        }
        let coin = listing.symbol.trim_end_matches("-USD");
        let name = meta_name?;
        (
            coin_ticker(coin).to_string(),
            None,
            name.strip_suffix(" USD").unwrap_or(name).to_string(),
        )
    } else {
        let exchange = listing.exchange.as_deref().map(exchange_label);
        let ticker = match exchange {
            Some(_) => listing
                .symbol
                .rsplit_once('.')
                .map_or(listing.symbol.as_str(), |(local, _)| local),
            None => listing.symbol.as_str(),
        }
        .to_string();
        let name = listing.name.or(meta_name.map(str::to_string))?;
        (ticker, exchange.map(str::to_string), name)
    };
    Some(Instrument {
        symbol: listing.symbol,
        ticker,
        exchange,
        name,
        kind: listing.kind,
        currency: currency.iso,
        isin,
        volume: meta.regular_market_volume.map(|volume| volume as i64),
    })
}

fn coin_ticker(coin: &str) -> &str {
    let code = coin.trim_end_matches(|c: char| c.is_ascii_digit());
    if coin.len() - code.len() >= 4 && code.chars().any(|c| c.is_ascii_alphabetic()) {
        code
    } else {
        coin
    }
}

fn as_isin(query: &str) -> Option<String> {
    let candidate = query.to_ascii_uppercase();
    let bytes = candidate.as_bytes();
    let shaped = bytes.len() == 12
        && bytes[..2].iter().all(u8::is_ascii_uppercase)
        && bytes[2..11].iter().all(u8::is_ascii_alphanumeric)
        && bytes[11].is_ascii_digit();
    if !shaped {
        return None;
    }
    let digits: Vec<u32> = candidate
        .chars()
        .flat_map(|c| {
            let value = c.to_digit(36).unwrap_or_default();
            if value < 10 {
                vec![value]
            } else {
                vec![value / 10, value % 10]
            }
        })
        .collect();
    let sum: u32 = digits
        .iter()
        .rev()
        .enumerate()
        .map(|(position, &digit)| {
            if position % 2 == 1 {
                let doubled = digit * 2;
                doubled / 10 + doubled % 10
            } else {
                digit
            }
        })
        .sum();
    (sum % 10 == 0).then_some(candidate)
}

#[cfg(test)]
mod tests {
    use super::as_isin;

    #[test]
    fn an_isin_needs_its_check_digit() {
        assert!(as_isin("IE00BK5BQT80").is_some());
        assert!(as_isin("us0378331005").is_some());
        assert!(as_isin("IE00BK5BQT81").is_none());
    }
}
