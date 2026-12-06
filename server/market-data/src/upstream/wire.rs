use serde::Deserialize;

#[derive(Deserialize)]
pub(super) struct SearchResponse {
    #[serde(default)]
    pub quotes: Vec<SearchQuote>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchQuote {
    #[serde(default)]
    pub symbol: String,
    pub quote_type: Option<String>,
    pub exchange: Option<String>,
    pub longname: Option<String>,
    pub shortname: Option<String>,
}

#[derive(Deserialize)]
pub(super) struct SparkEnvelope {
    pub spark: SparkBody,
}

#[derive(Deserialize)]
pub(super) struct SparkBody {
    pub result: Option<Vec<SparkResult>>,
}

#[derive(Deserialize)]
pub(super) struct SparkResult {
    pub symbol: String,
    #[serde(default)]
    pub response: Vec<ChartResult>,
}

#[derive(Deserialize)]
pub(super) struct ChartEnvelope {
    pub chart: ChartBody,
}

#[derive(Deserialize)]
pub(super) struct ChartBody {
    pub result: Option<Vec<ChartResult>>,
}

#[derive(Debug, Deserialize)]
pub struct ChartResult {
    pub meta: ChartMeta,
    #[serde(default)]
    pub timestamp: Vec<i64>,
    pub indicators: Option<Indicators>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChartMeta {
    pub currency: Option<String>,
    pub regular_market_price: Option<f64>,
    pub regular_market_time: Option<i64>,
    pub regular_market_volume: Option<f64>,
    pub long_name: Option<String>,
    pub short_name: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct Indicators {
    #[serde(default)]
    pub quote: Vec<QuoteIndicator>,
}

#[derive(Debug, Deserialize)]
pub struct QuoteIndicator {
    #[serde(default)]
    pub close: Vec<Option<f64>>,
}
