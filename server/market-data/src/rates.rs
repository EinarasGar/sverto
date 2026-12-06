use std::collections::HashMap;
use std::str::FromStr;

use futures::{stream, StreamExt};

use rust_decimal::Decimal;
use time::{format_description::well_known::Rfc3339, OffsetDateTime};

use crate::currency::{quote_currency, QuoteCurrency};
use crate::models::{BaseType, PairHistory, PairRate, PairRequest, PriceSource, RateValue};
use crate::upstream::{ChartMeta, ChartResult, UpstreamClient, MAX_SPARK_SYMBOLS};

const HISTORY_CONCURRENCY: usize = 4;

pub async fn latest(upstream: &UpstreamClient, pairs: Vec<PairRequest>) -> Vec<PairRate> {
    let sourced = sourced_pairs(pairs);
    let symbols = unique_symbols(&sourced);

    let mut metas: HashMap<String, ChartMeta> = HashMap::new();
    for chunk in symbols.chunks(MAX_SPARK_SYMBOLS) {
        match upstream.spark(chunk).await {
            Ok(results) => metas.extend(results),
            Err(error) => tracing::warn!(error = %error, symbols = ?chunk, "latest quotes failed"),
        }
    }

    sourced
        .into_iter()
        .filter_map(|(pair, sources)| {
            let (source, meta, currency) = pick_source(&sources, |symbol| metas.get(symbol))?;
            let price = Decimal::from_str(&meta.regular_market_price?.to_string()).ok()?;
            let rate = to_rate(price, &currency, source)?;
            let timestamp = meta
                .regular_market_time
                .and_then(|seconds| OffsetDateTime::from_unix_timestamp(seconds).ok())
                .unwrap_or_else(OffsetDateTime::now_utc);
            Some(PairRate {
                base: pair.base,
                quote: pair.quote,
                rate,
                timestamp: timestamp.format(&Rfc3339).ok()?,
            })
        })
        .collect()
}

pub async fn history(
    upstream: &UpstreamClient,
    pairs: Vec<PairRequest>,
    from: Option<i64>,
) -> Vec<PairHistory> {
    let sourced = sourced_pairs(pairs);
    let symbols = unique_symbols(&sourced);

    let charts: HashMap<String, ChartResult> = stream::iter(symbols)
        .map(|symbol| async move {
            let chart = upstream.daily_chart(&symbol, from).await;
            (symbol, chart)
        })
        .buffer_unordered(HISTORY_CONCURRENCY)
        .filter_map(|(symbol, chart)| async move {
            match chart {
                Ok(Some(chart)) => Some((symbol, chart)),
                Ok(None) => {
                    tracing::warn!(symbol, "no price history for symbol");
                    None
                }
                Err(error) => {
                    tracing::warn!(symbol, error = %error, "price history failed");
                    None
                }
            }
        })
        .collect()
        .await;

    sourced
        .into_iter()
        .filter_map(|(pair, sources)| {
            let (source, _, currency) = pick_source(&sources, |symbol| {
                charts.get(symbol).map(|chart| &chart.meta)
            })?;
            let chart = charts.get(&source.symbol)?;
            let closes = chart
                .indicators
                .as_ref()
                .and_then(|indicators| indicators.quote.first())
                .map(|quote| quote.close.as_slice())
                .unwrap_or_default();
            let rates = chart
                .timestamp
                .iter()
                .zip(closes)
                .filter_map(|(seconds, close)| {
                    let price = Decimal::from_str(&((*close)? as f32).to_string()).ok()?;
                    let rate = to_rate(price, &currency, source)?;
                    let timestamp = OffsetDateTime::from_unix_timestamp(*seconds)
                        .ok()?
                        .format(&Rfc3339)
                        .ok()?;
                    Some(RateValue { rate, timestamp })
                })
                .collect();
            Some(PairHistory {
                base: pair.base,
                quote: pair.quote,
                rates,
            })
        })
        .collect()
}

fn sourced_pairs(pairs: Vec<PairRequest>) -> Vec<(PairRequest, Vec<PriceSource>)> {
    pairs
        .into_iter()
        .map(|pair| {
            let sources = price_sources(&pair);
            (pair, sources)
        })
        .filter(|(_, sources)| !sources.is_empty())
        .collect()
}

fn price_sources(pair: &PairRequest) -> Vec<PriceSource> {
    match pair.base_type {
        BaseType::Instrument => vec![PriceSource {
            symbol: pair.base.clone(),
            inverted: false,
            currency: pair.quote.clone(),
        }],
        BaseType::Currency if pair.base == pair.quote => vec![],
        BaseType::Currency => vec![
            PriceSource {
                symbol: format!("{}{}=X", pair.base, pair.quote),
                inverted: false,
                currency: pair.quote.clone(),
            },
            PriceSource {
                symbol: format!("{}{}=X", pair.quote, pair.base),
                inverted: true,
                currency: pair.base.clone(),
            },
        ],
    }
}

fn pick_source<'a>(
    sources: &'a [PriceSource],
    meta_of: impl Fn(&str) -> Option<&'a ChartMeta>,
) -> Option<(&'a PriceSource, &'a ChartMeta, QuoteCurrency)> {
    let mut usable: Vec<(&PriceSource, &ChartMeta, QuoteCurrency)> = sources
        .iter()
        .filter_map(|source| {
            let meta = meta_of(&source.symbol)?;
            let currency = checked_currency(meta, source)?;
            Some((source, meta, currency))
        })
        .collect();
    let above_one = usable
        .iter()
        .position(|(_, meta, _)| meta.regular_market_price.is_some_and(|price| price >= 1.0));
    match above_one {
        Some(index) => Some(usable.swap_remove(index)),
        None => usable.into_iter().next(),
    }
}

fn unique_symbols(sourced: &[(PairRequest, Vec<PriceSource>)]) -> Vec<String> {
    let mut symbols: Vec<String> = sourced
        .iter()
        .flat_map(|(_, sources)| sources.iter().map(|source| source.symbol.clone()))
        .collect();
    symbols.sort();
    symbols.dedup();
    symbols
}

fn checked_currency(meta: &ChartMeta, source: &PriceSource) -> Option<QuoteCurrency> {
    let currency = quote_currency(meta.currency.as_deref()?);
    if currency.iso != source.currency {
        tracing::warn!(
            symbol = %source.symbol,
            quoted_in = %currency.iso,
            requested = %source.currency,
            "symbol is quoted in another currency, skipping"
        );
        return None;
    }
    Some(currency)
}

fn to_rate(price: Decimal, currency: &QuoteCurrency, source: &PriceSource) -> Option<Decimal> {
    if price <= Decimal::ZERO {
        return None;
    }
    let price = price / currency.divisor;
    let rate = if source.inverted {
        Decimal::ONE / price
    } else {
        price
    };
    Some(rate.round_dp(12).normalize())
}
