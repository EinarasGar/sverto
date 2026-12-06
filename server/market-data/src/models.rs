use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct SearchRequest {
    pub query: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Instrument {
    pub symbol: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub name: String,
    pub kind: InstrumentKind,
    pub currency: String,
    pub isin: Option<String>,
    pub volume: Option<i64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum InstrumentKind {
    Stock,
    Etf,
    Fund,
    Crypto,
}

pub struct Listing {
    pub symbol: String,
    pub kind: InstrumentKind,
    pub exchange: Option<String>,
    pub name: Option<String>,
}

pub struct PriceSource {
    pub symbol: String,
    pub inverted: bool,
    pub currency: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BaseType {
    Currency,
    Instrument,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PairRequest {
    pub base: String,
    pub base_type: BaseType,
    pub quote: String,
}

#[derive(Deserialize)]
pub struct LatestRequest {
    pub pairs: Vec<PairRequest>,
}

#[derive(Deserialize)]
pub struct HistoryRequest {
    pub pairs: Vec<PairRequest>,
    pub from: Option<i64>,
}

#[derive(Serialize)]
pub struct PairRate {
    pub base: String,
    pub quote: String,
    pub rate: Decimal,
    pub timestamp: String,
}

#[derive(Serialize)]
pub struct PairHistory {
    pub base: String,
    pub quote: String,
    pub rates: Vec<RateValue>,
}

#[derive(Serialize)]
pub struct RateValue {
    pub rate: Decimal,
    pub timestamp: String,
}
