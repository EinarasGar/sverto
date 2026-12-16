use crate::models::{
    MappedTransaction, ProviderCashKind, ProviderInstrument, ProviderTransaction,
    SkippedTransaction,
};
use serde_json::Value;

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
