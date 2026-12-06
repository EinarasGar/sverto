use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use time::format_description::well_known::Rfc3339;
use time::OffsetDateTime;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum PairBaseType {
    Currency,
    Instrument,
}

#[derive(Debug, Clone, Serialize)]
pub struct PairRequest {
    pub base: String,
    pub base_type: PairBaseType,
    pub quote: String,
}

#[derive(Serialize)]
struct RatesRequestBody<'a> {
    pairs: &'a [PairRequest],
    #[serde(skip_serializing_if = "Option::is_none")]
    from: Option<i64>,
}

#[derive(Serialize)]
struct SearchRequestBody<'a> {
    query: &'a str,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum InstrumentKind {
    Stock,
    Etf,
    Fund,
    Crypto,
}

#[derive(Debug, Clone, Deserialize)]
pub struct InstrumentEntry {
    pub symbol: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub name: String,
    pub kind: InstrumentKind,
    pub currency: String,
    pub isin: Option<String>,
    pub volume: Option<i64>,
}

#[derive(Deserialize)]
pub struct LatestRateEntry {
    pub base: String,
    pub quote: String,
    pub rate: Decimal,
}

#[derive(Deserialize)]
struct RawHistoryRateEntry {
    rate: Decimal,
    timestamp: String,
}

#[derive(Deserialize)]
struct RawHistoryEntry {
    base: String,
    quote: String,
    rates: Vec<RawHistoryRateEntry>,
}

pub struct HistoryRateEntry {
    pub rate: Decimal,
    pub recorded_at: OffsetDateTime,
}

pub struct HistoryEntry {
    pub base: String,
    pub quote: String,
    pub rates: Vec<HistoryRateEntry>,
}

pub struct MarketDataClient {
    client: observability::TracedHttpClient,
    base_url: String,
    api_key: Option<String>,
}

impl Default for MarketDataClient {
    fn default() -> Self {
        Self::new()
    }
}

impl MarketDataClient {
    pub fn new() -> Self {
        let base_url =
            std::env::var("MARKET_DATA_URL").unwrap_or_else(|_| "http://localhost:7009".into());
        let api_key = std::env::var("MARKET_DATA_API_KEY")
            .ok()
            .filter(|k| !k.is_empty());
        Self {
            client: observability::create_http_client(),
            base_url,
            api_key,
        }
    }

    fn request(&self, url: &str) -> observability::TracedRequestBuilder {
        let mut req = self.client.post(url);
        if let Some(key) = &self.api_key {
            req = req.header("x-api-key", key);
        }
        req
    }

    #[tracing::instrument(
        level = "debug",
        skip_all,
        fields(
            otel.kind = "client",
            server.address = %self.base_url,
            url.full = tracing::field::Empty,
            query = %query
        )
    )]
    pub async fn search(
        &self,
        query: &str,
    ) -> Result<Vec<InstrumentEntry>, Box<dyn std::error::Error + Send + Sync>> {
        let url = format!("{}/instruments/search", self.base_url);
        tracing::Span::current().record("url.full", url.as_str());
        Ok(self
            .request(&url)
            .json(&SearchRequestBody { query })
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?)
    }

    #[tracing::instrument(
        level = "debug",
        skip_all,
        fields(
            otel.kind = "client",
            server.address = %self.base_url,
            url.full = tracing::field::Empty,
            pairs = %pairs_label(pairs)
        )
    )]
    pub async fn get_latest(
        &self,
        pairs: &[PairRequest],
    ) -> Result<Vec<LatestRateEntry>, Box<dyn std::error::Error + Send + Sync>> {
        let url = format!("{}/rates/latest", self.base_url);
        tracing::Span::current().record("url.full", url.as_str());
        Ok(self
            .request(&url)
            .json(&RatesRequestBody { pairs, from: None })
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?)
    }

    #[tracing::instrument(
        level = "debug",
        skip_all,
        fields(
            otel.kind = "client",
            server.address = %self.base_url,
            url.full = tracing::field::Empty,
            pairs = %pairs_label(pairs)
        )
    )]
    pub async fn get_history(
        &self,
        pairs: &[PairRequest],
        from: Option<OffsetDateTime>,
    ) -> Result<Vec<HistoryEntry>, Box<dyn std::error::Error + Send + Sync>> {
        let url = format!("{}/rates/history", self.base_url);
        tracing::Span::current().record("url.full", url.as_str());
        let body = RatesRequestBody {
            pairs,
            from: from.map(|f| f.unix_timestamp()),
        };

        let raw: Vec<RawHistoryEntry> = self
            .request(&url)
            .json(&body)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;

        Ok(raw
            .into_iter()
            .map(|entry| HistoryEntry {
                base: entry.base,
                quote: entry.quote,
                rates: entry
                    .rates
                    .into_iter()
                    .filter_map(|r| {
                        OffsetDateTime::parse(&r.timestamp, &Rfc3339)
                            .map_err(|e| {
                                tracing::warn!(
                                    timestamp = %r.timestamp,
                                    error = &e as &dyn std::error::Error,
                                    error.type = "time::error::Parse",
                                    "unparseable history timestamp, skipping"
                                )
                            })
                            .ok()
                            .map(|recorded_at| HistoryRateEntry {
                                rate: r.rate,
                                recorded_at,
                            })
                    })
                    .collect(),
            })
            .collect())
    }
}

fn pairs_label(pairs: &[PairRequest]) -> String {
    pairs
        .iter()
        .map(|p| format!("{}/{}", p.base, p.quote))
        .collect::<Vec<_>>()
        .join(",")
}
