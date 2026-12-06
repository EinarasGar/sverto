mod currency;
mod exchanges;
mod models;
mod rates;
mod routes;
mod search;
mod upstream;

use std::net::SocketAddr;

use anyhow::Context;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();
    observability::initialize_tracing_subscriber("market_data");

    let port: u16 = std::env::var("MARKET_DATA_PORT")
        .context("MARKET_DATA_PORT must be set")?
        .parse()
        .context("MARKET_DATA_PORT must be a port number")?;
    let api_key =
        std::env::var("MARKET_DATA_API_KEY").context("MARKET_DATA_API_KEY must be set")?;

    let app = routes::router(upstream::UpstreamClient::new(), api_key);
    let listener = tokio::net::TcpListener::bind(SocketAddr::from(([0, 0, 0, 0], port))).await?;
    tracing::info!(port, "market data service listening");
    axum::serve(listener, app).await?;
    Ok(())
}
