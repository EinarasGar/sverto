mod wire;

use anyhow::{bail, Context};
use observability::TracedHttpClient;

use wire::{ChartEnvelope, SearchResponse, SparkEnvelope};
pub use wire::{ChartMeta, ChartResult, SearchQuote};

const SEARCH_URL: &str = "https://query2.finance.yahoo.com/v1/finance/search";
const SPARK_URL: &str = "https://query1.finance.yahoo.com/v7/finance/spark";
const CHART_URL: &str = "https://query1.finance.yahoo.com/v8/finance/chart";
const USER_AGENT: &str = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
pub const MAX_SPARK_SYMBOLS: usize = 20;

#[derive(Clone)]
pub struct UpstreamClient {
    http: TracedHttpClient,
}

impl UpstreamClient {
    pub fn new() -> Self {
        Self {
            http: observability::create_http_client(),
        }
    }

    #[tracing::instrument(level = "debug", skip(self))]
    pub async fn search(&self, query: &str, max_results: u32) -> anyhow::Result<Vec<SearchQuote>> {
        let response = self
            .http
            .get(SEARCH_URL)
            .header("User-Agent", USER_AGENT)
            .query(&[
                ("q", query),
                ("quotesCount", &max_results.to_string()),
                ("newsCount", "0"),
                ("listsCount", "0"),
            ])
            .send()
            .await?;
        let status = response.status();
        if !status.is_success() {
            bail!("upstream search returned {status}");
        }
        let body: SearchResponse = response.json().await.context("upstream search body")?;
        Ok(body.quotes)
    }

    #[tracing::instrument(level = "debug", skip(self), fields(symbols = symbols.len()))]
    pub async fn spark(&self, symbols: &[String]) -> anyhow::Result<Vec<(String, ChartMeta)>> {
        if symbols.is_empty() {
            return Ok(vec![]);
        }
        if symbols.len() > MAX_SPARK_SYMBOLS {
            bail!("spark takes at most {MAX_SPARK_SYMBOLS} symbols");
        }
        let response = self
            .http
            .get(SPARK_URL)
            .header("User-Agent", USER_AGENT)
            .query(&[
                ("symbols", symbols.join(",").as_str()),
                ("range", "1d"),
                ("interval", "1d"),
            ])
            .send()
            .await?;
        let status = response.status();
        if !status.is_success() {
            bail!("upstream quotes returned {status}");
        }
        let body: SparkEnvelope = response.json().await.context("upstream quotes body")?;
        Ok(body
            .spark
            .result
            .unwrap_or_default()
            .into_iter()
            .filter_map(|result| {
                let chart = result.response.into_iter().next()?;
                Some((result.symbol, chart.meta))
            })
            .collect())
    }

    #[tracing::instrument(level = "debug", skip(self))]
    pub async fn daily_chart(
        &self,
        symbol: &str,
        from: Option<i64>,
    ) -> anyhow::Result<Option<ChartResult>> {
        let now = time::OffsetDateTime::now_utc().unix_timestamp();
        let response = self
            .http
            .get(format!("{CHART_URL}/{symbol}"))
            .header("User-Agent", USER_AGENT)
            .query(&[
                ("period1", from.unwrap_or(0).to_string()),
                ("period2", now.to_string()),
                ("interval", "1d".to_string()),
            ])
            .send()
            .await?;
        let status = response.status();
        if status.as_u16() == 404 {
            return Ok(None);
        }
        if !status.is_success() {
            bail!("upstream history for {symbol} returned {status}");
        }
        let body: ChartEnvelope = response.json().await.context("upstream history body")?;
        Ok(body.chart.result.and_then(|mut results| results.pop()))
    }
}
