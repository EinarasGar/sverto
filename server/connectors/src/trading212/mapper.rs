use crate::models::{
    MappedTransaction, ProviderCashKind, ProviderInstrument, ProviderTransaction,
    SkippedTransaction,
};
use serde_json::Value;
use std::collections::HashMap;

fn skipped(external_id: impl Into<String>, reason: impl Into<String>) -> MappedTransaction {
    MappedTransaction::Skipped(SkippedTransaction {
        external_id: external_id.into(),
        reason: reason.into(),
    })
}

// Trading 212 tickers name the listing: AAPL_US_EQ trades in the US, VWCEd_EQ on Xetra,
// VUAGl_EQ in London. The exchange names are the ones in Sverto's listed tickers.
fn instrument(ticker: &str, details: Option<&Value>) -> ProviderInstrument {
    let listing = ticker.strip_suffix("_EQ").unwrap_or(ticker);
    let (symbol, exchanges): (&str, &[&str]) = match listing.strip_suffix("_US") {
        Some(symbol) => (
            symbol,
            &["NASDAQ", "NYSE", "NYSEARCA", "NYSEAMERICAN", "CBOE", "OTC"],
        ),
        None => match listing.char_indices().last() {
            Some((at, venue)) if venue.is_ascii_lowercase() => (
                &listing[..at],
                match venue {
                    'l' => &["LSE"],
                    'd' => &["XETRA"],
                    'a' => &["AMS"],
                    'p' => &["PAR"],
                    'm' => &["MIL"],
                    'e' => &["BME"],
                    's' => &["SIX"],
                    'b' => &["BRU"],
                    _ => &[],
                },
            ),
            _ => (listing, &[]),
        },
    };
    let detail = |field: &str| {
        details
            .and_then(|details| details.get(field))
            .and_then(|value| value.as_str())
            .map(str::to_string)
    };
    ProviderInstrument {
        isin: detail("isin"),
        // London listings report their prices in pence.
        currency: detail("currency").map(|currency| match currency.as_str() {
            "GBX" | "GBp" => "GBP".to_string(),
            _ => currency,
        }),
        symbol: symbol.to_string(),
        exchanges: exchanges
            .iter()
            .map(|exchange| exchange.to_string())
            .collect(),
        name: detail("name"),
    }
}

fn parse_rfc3339(s: &str) -> Option<time::OffsetDateTime> {
    time::OffsetDateTime::parse(s, &time::format_description::well_known::Rfc3339).ok()
}

pub fn map_transaction(raw: &Value) -> MappedTransaction {
    let tx_type = raw
        .get("type")
        .and_then(|v| v.as_str())
        .unwrap_or("unknown");
    let Some(external_id) = raw
        .get("reference")
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(
            "<missing reference>",
            "missing reference — cannot identify transaction",
        );
    };

    let cash_kind = match tx_type.to_lowercase().as_str() {
        "deposit" | "withdrawal" | "withdraw" | "transfer" => ProviderCashKind::Transfer,
        "interest" | "interest_on_free_cash" | "lending_interest" => ProviderCashKind::Interest,
        "account_fee" | "fee" => ProviderCashKind::Fee,
        _ => return skipped(external_id, "needs asset mapping — not imported"),
    };

    let Some(amount) = raw.get("amount").and_then(crate::util::parse_decimal) else {
        return skipped(external_id, "missing or unparseable amount");
    };
    let Some(currency) = raw
        .get("currency")
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(external_id, "missing currency");
    };
    let Some(date) = raw
        .get("dateTime")
        .and_then(|v| v.as_str())
        .and_then(parse_rfc3339)
    else {
        return skipped(external_id, "missing or unparseable dateTime");
    };
    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .unwrap_or(tx_type)
        .to_string();

    MappedTransaction::Provider(ProviderTransaction {
        external_id,
        amount,
        currency,
        date,
        description,
        asset_identifier: None,
        quantity: None,
        counterparty_iban: None,
        counterparty_name: None,
        instrument: None,
        cash_kind,
    })
}

fn id_string(value: &Value) -> String {
    value.to_string().trim_matches('"').to_string()
}

/// Trading 212 lists each fill of an order as its own item under the order id, so fills are
/// grouped and mapped together; a fill repeated on several pages counts once.
#[derive(Default)]
pub(crate) struct OrderFills {
    orders: Vec<(String, Vec<(String, Value)>)>,
    by_order: HashMap<String, usize>,
    unidentified: Vec<Value>,
}

impl OrderFills {
    pub(crate) fn add(&mut self, raw: &Value) {
        let order = raw.get("order").unwrap_or(raw);
        let Some(order_id) = order.get("id").filter(|v| !v.is_null()).map(id_string) else {
            self.unidentified.push(raw.clone());
            return;
        };
        let fill_id = raw
            .get("fill")
            .and_then(|fill| fill.get("id"))
            .filter(|v| !v.is_null())
            .map(id_string)
            .unwrap_or_default();
        let index = *self.by_order.entry(order_id.clone()).or_insert_with(|| {
            self.orders.push((order_id, Vec::new()));
            self.orders.len() - 1
        });
        let fills = &mut self.orders[index].1;
        match fills.iter_mut().find(|(id, _)| *id == fill_id) {
            Some(existing) => existing.1 = raw.clone(),
            None => fills.push((fill_id, raw.clone())),
        }
    }

    pub(crate) fn map(self) -> Vec<MappedTransaction> {
        let unidentified = self.unidentified.iter().map(map_order);
        let orders = self.orders.into_iter().map(|(_, fills)| {
            let fills: Vec<Value> = fills.into_iter().map(|(_, raw)| raw).collect();
            map_order_fills(&fills)
        });
        unidentified.chain(orders).collect()
    }
}

fn map_order_fills(fills: &[Value]) -> MappedTransaction {
    let Some((first, rest)) = fills.split_first() else {
        return skipped("<missing order id>", "order has no history items");
    };
    let mut combined = match map_order(first) {
        MappedTransaction::Provider(tx) => tx,
        other => return other,
    };
    // A single fill keeps its description, so its stored hash does not change.
    if rest.is_empty() {
        return MappedTransaction::Provider(combined);
    }
    for raw in rest {
        let fill = match map_order(raw) {
            MappedTransaction::Provider(fill) => fill,
            MappedTransaction::Skipped(skip) => {
                return skipped(
                    skip.external_id,
                    format!("{} (one of {} fills)", skip.reason, fills.len()),
                );
            }
        };
        if fill.currency != combined.currency || fill.asset_identifier != combined.asset_identifier
        {
            return skipped(
                combined.external_id,
                "fills of one order differ in currency or instrument",
            );
        }
        combined.amount += fill.amount;
        combined.quantity = match (combined.quantity, fill.quantity) {
            (Some(total), Some(quantity)) => Some(total + quantity),
            _ => None,
        };
        combined.date = combined.date.min(fill.date);
    }
    let side = if combined.quantity.is_some_and(|q| q.is_sign_negative()) {
        "SELL"
    } else {
        "BUY"
    };
    combined.description = format!(
        "{side} {} {}",
        combined.quantity.unwrap_or_default(),
        combined.asset_identifier.as_deref().unwrap_or_default()
    );
    MappedTransaction::Provider(combined)
}

pub fn map_order(raw: &Value) -> MappedTransaction {
    let order = raw.get("order").unwrap_or(raw);
    let fill = raw.get("fill").unwrap_or(raw);

    let Some(external_id) = order
        .get("id")
        .filter(|v| !v.is_null())
        .map(|v| v.to_string().trim_matches('"').to_string())
    else {
        return skipped(
            "<missing order id>",
            "missing order id — cannot identify order",
        );
    };

    let status = order
        .get("status")
        .and_then(|v| v.as_str())
        .unwrap_or("unknown");
    if status != "FILLED" {
        return skipped(external_id, format!("order not filled (status: {status})"));
    }

    let Some(ticker) = order
        .get("ticker")
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(external_id, "missing ticker");
    };
    let side = order.get("side").and_then(|v| v.as_str()).unwrap_or("BUY");
    let Some(fill_quantity) = fill.get("quantity").and_then(crate::util::parse_decimal) else {
        return skipped(external_id, "missing or unparseable fill quantity");
    };
    let quantity = if side == "SELL" {
        -fill_quantity.abs()
    } else {
        fill_quantity.abs()
    };

    let Some(net_value) = fill
        .get("walletImpact")
        .and_then(|w| w.get("netValue"))
        .and_then(crate::util::parse_decimal)
        .or_else(|| {
            order
                .get("filledValue")
                .and_then(crate::util::parse_decimal)
        })
    else {
        return skipped(external_id, "missing or unparseable fill value");
    };
    let amount = if side == "SELL" {
        net_value.abs()
    } else {
        -net_value.abs()
    };

    let Some(currency) = fill
        .get("walletImpact")
        .and_then(|w| w.get("currency"))
        .or_else(|| order.get("currency"))
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(external_id, "missing currency");
    };
    let Some(date) = fill
        .get("filledAt")
        .or_else(|| order.get("createdAt"))
        .and_then(|v| v.as_str())
        .and_then(parse_rfc3339)
    else {
        return skipped(external_id, "missing or unparseable fill date");
    };

    MappedTransaction::Provider(ProviderTransaction {
        external_id,
        amount,
        currency,
        date,
        instrument: Some(instrument(&ticker, order.get("instrument"))),
        description: format!("{side} {quantity} {ticker}"),
        asset_identifier: Some(ticker),
        quantity: Some(quantity),
        counterparty_iban: None,
        counterparty_name: None,
        cash_kind: ProviderCashKind::Other,
    })
}

pub fn map_dividend(raw: &Value) -> MappedTransaction {
    let Some(external_id) = raw
        .get("reference")
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(
            "<missing reference>",
            "missing reference — cannot identify dividend",
        );
    };
    let Some(ticker) = raw
        .get("ticker")
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(external_id, "missing ticker");
    };
    let Some(amount) = raw.get("amount").and_then(crate::util::parse_decimal) else {
        return skipped(external_id, "missing or unparseable amount");
    };
    let Some(currency) = raw
        .get("currency")
        .and_then(|v| v.as_str())
        .map(str::to_string)
    else {
        return skipped(external_id, "missing currency");
    };
    let Some(date) = raw
        .get("paidOn")
        .and_then(|v| v.as_str())
        .and_then(parse_rfc3339)
    else {
        return skipped(external_id, "missing or unparseable paidOn date");
    };

    MappedTransaction::Provider(ProviderTransaction {
        external_id,
        amount,
        currency,
        date,
        instrument: Some(instrument(&ticker, raw.get("instrument"))),
        description: format!("Dividend {ticker}"),
        asset_identifier: Some(ticker),
        quantity: None,
        counterparty_iban: None,
        counterparty_name: None,
        cash_kind: ProviderCashKind::Other,
    })
}

#[cfg(test)]
mod tests {
    use rust_decimal_macros::dec;
    use serde_json::json;

    use super::*;

    fn fill(order_id: i64, fill_id: i64, side: &str, quantity: f64, net: f64, at: &str) -> Value {
        json!({
            "order": {
                "id": order_id, "status": "FILLED", "side": side, "ticker": "ACME_US_EQ",
                "currency": "GBP", "instrument": {"isin": "US0000000001", "currency": "USD"}
            },
            "fill": {
                "id": fill_id, "quantity": quantity, "filledAt": at,
                "walletImpact": {"currency": "GBP", "netValue": net}
            }
        })
    }

    fn provider(mapped: MappedTransaction) -> ProviderTransaction {
        match mapped {
            MappedTransaction::Provider(tx) => tx,
            MappedTransaction::Skipped(skip) => panic!("skipped: {}", skip.reason),
        }
    }

    #[test]
    fn a_single_fill_maps_exactly_as_before() {
        let raw = fill(7, 70, "BUY", 1.5, 30.0, "2026-01-05T10:00:00Z");
        let combined = provider(map_order_fills(std::slice::from_ref(&raw)));
        let single = provider(map_order(&raw));
        assert_eq!(combined.external_hash(), single.external_hash());
    }

    #[test]
    fn fills_of_one_order_are_summed() {
        let fills = [
            fill(7, 71, "BUY", 2.0, 40.0, "2026-01-05T10:00:01Z"),
            fill(7, 70, "BUY", 0.5, 10.0, "2026-01-05T10:00:00Z"),
        ];
        let tx = provider(map_order_fills(&fills));
        assert_eq!(tx.external_id, "7");
        assert_eq!(tx.quantity, Some(dec!(2.5)));
        assert_eq!(tx.amount, dec!(-50));
        assert_eq!(tx.date, parse_rfc3339("2026-01-05T10:00:00Z").unwrap());
        assert_eq!(tx.description, "BUY 2.5 ACME_US_EQ");
    }

    #[test]
    fn sells_are_summed_as_negative_quantities() {
        let fills = [
            fill(8, 80, "SELL", 1.0, 20.0, "2026-02-01T09:00:00Z"),
            fill(8, 81, "SELL", 3.0, 60.0, "2026-02-01T09:00:02Z"),
        ];
        let tx = provider(map_order_fills(&fills));
        assert_eq!(tx.quantity, Some(dec!(-4)));
        assert_eq!(tx.amount, dec!(80));
        assert!(tx.description.starts_with("SELL -4"), "{}", tx.description);
    }

    #[test]
    fn a_fill_seen_on_several_pages_counts_once_and_orders_stay_apart() {
        let mut fills = OrderFills::default();
        fills.add(&fill(7, 70, "BUY", 1.0, 10.0, "2026-01-05T10:00:00Z"));
        fills.add(&fill(9, 90, "BUY", 4.0, 8.0, "2026-01-06T10:00:00Z"));
        fills.add(&fill(7, 71, "BUY", 2.0, 20.0, "2026-01-05T10:00:01Z"));
        fills.add(&fill(7, 70, "BUY", 1.0, 10.0, "2026-01-05T10:00:00Z"));
        let txs: Vec<ProviderTransaction> = fills.map().into_iter().map(provider).collect();
        assert_eq!(txs.len(), 2);
        assert_eq!(txs[0].quantity, Some(dec!(3)));
        assert_eq!(txs[0].amount, dec!(-30));
        assert_eq!(txs[1].quantity, Some(dec!(4)));
    }

    #[test]
    fn unfilled_orders_are_still_skipped() {
        let mut raw = fill(5, 50, "SELL", 1.0, 1.0, "2026-01-01T00:00:00Z");
        raw["order"]["status"] = json!("CANCELLED");
        let mut fills = OrderFills::default();
        fills.add(&raw);
        assert!(matches!(
            fills.map().as_slice(),
            [MappedTransaction::Skipped(_)]
        ));
    }
}
