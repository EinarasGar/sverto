use std::sync::Arc;

use axum::{
    extract::{Request, State},
    http::StatusCode,
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::post,
    Json, Router,
};
use tower_http::trace::TraceLayer;

use crate::models::{
    HistoryRequest, Instrument, LatestRequest, PairHistory, PairRate, SearchRequest,
};
use crate::upstream::UpstreamClient;
use crate::{rates, search};

pub fn router(upstream: UpstreamClient, api_key: String) -> Router {
    Router::new()
        .route("/instruments/search", post(search_instruments))
        .route("/rates/latest", post(latest_rates))
        .route("/rates/history", post(rate_history))
        .with_state(upstream)
        .layer(middleware::from_fn_with_state(
            Arc::<str>::from(api_key),
            require_api_key,
        ))
        .layer(TraceLayer::new_for_http())
}

async fn require_api_key(
    State(api_key): State<Arc<str>>,
    request: Request,
    next: Next,
) -> Response {
    let authorized = request
        .headers()
        .get("x-api-key")
        .is_some_and(|key| key.as_bytes() == api_key.as_bytes());
    if !authorized {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    next.run(request).await
}

async fn search_instruments(
    State(upstream): State<UpstreamClient>,
    Json(request): Json<SearchRequest>,
) -> Result<Json<Vec<Instrument>>, (StatusCode, String)> {
    search::search(&upstream, &request.query)
        .await
        .map(Json)
        .map_err(|error| {
            tracing::warn!(error = %error, "instrument search failed");
            (StatusCode::BAD_GATEWAY, error.to_string())
        })
}

async fn latest_rates(
    State(upstream): State<UpstreamClient>,
    Json(request): Json<LatestRequest>,
) -> Json<Vec<PairRate>> {
    Json(rates::latest(&upstream, request.pairs).await)
}

async fn rate_history(
    State(upstream): State<UpstreamClient>,
    Json(request): Json<HistoryRequest>,
) -> Json<Vec<PairHistory>> {
    Json(rates::history(&upstream, request.pairs, request.from).await)
}
