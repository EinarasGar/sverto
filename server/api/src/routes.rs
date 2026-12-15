#[cfg(any(feature = "database", feature = "clerk"))]
use crate::auth_middleware::authenticate_or_api_token;
use crate::{
    auth_middleware::{authenticate, enforce_user_ownership},
    handlers, mcp,
    openapi::build_openapi_json,
    AppState,
};
use axum::{
    http::{header, HeaderValue, Method},
    response::{Html, IntoResponse},
    routing::{delete, get, post, put},
    Router,
};
use std::sync::Arc;
use tower_governor::{
    governor::GovernorConfigBuilder, key_extractor::SmartIpKeyExtractor, GovernorLayer,
};
use tower_http::catch_panic::CatchPanicLayer;
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;
use utoipa_rapidoc::RapiDoc;
use utoipa_redoc::Redoc;

#[rustfmt::skip]
pub(crate) fn create_router(state: AppState) -> Router {
    let token_user_routes = Router::new()
        .route("/transactions/groups",                          post(handlers::transaction_groups::add_transaction_group)
                                                                    .put(handlers::transaction_groups::group_individual_transactions)
                                                                    .get(handlers::transaction_groups::get_transaction_groups))
        .route("/transactions/groups/{group_id}",               put(handlers::transaction_groups::update_transaction_group))
        .route("/transactions/groups/{group_id}",               delete(handlers::transaction_groups::delete_transaction_group))
        .route("/transactions/{transaction_id}",                put(handlers::transactions::update_transaction))
        .route("/transactions/{transaction_id}",                delete(handlers::transactions::delete_transaction))
        .route("/transactions/{transaction_id}/visibility",     put(handlers::transactions::set_transaction_visibility))
        .route("/transactions/visibility",                      put(handlers::transactions::set_transactions_visibility))
        .route("/transactions",                                 get(handlers::transactions::get_transactions)
                                                                    .delete(handlers::transactions::delete_transactions))
        .route("/transactions/individual",                      post(handlers::individual_transactions::add_individual_transaction)
                                                                    .get(handlers::individual_transactions::get_individual_transactions))
        .route("/transactions/individual/{transaction_id}",     put(handlers::individual_transactions::update_individual_transaction)
                                                                    .get(handlers::individual_transactions::get_single))
        .route("/counterparties",                               get(handlers::transactions::search_counterparties))
        .route("/categories",                                   get(handlers::user_category_handler::get_categories)
                                                                    .post(handlers::user_category_handler::post_user_category))
        .route("/categories/{category_id}",                     get(handlers::user_category_handler::get_user_category)
                                                                    .put(handlers::user_category_handler::put_user_category)
                                                                    .delete(handlers::user_category_handler::delete_user_category))
        .route("/categories/types",                             get(handlers::user_category_handler::get_user_category_types)
                                                                    .post(handlers::user_category_handler::post_user_category_type))
        .route("/categories/types/{type_id}",                   put(handlers::user_category_handler::put_user_category_type)
                                                                    .delete(handlers::user_category_handler::delete_user_category_type))
        .route("/assets",                                       get(handlers::user_asset_handler::get_user_assets)
                                                                    .post(handlers::user_asset_handler::post_custom_asset))
        .route("/assets/{asset_id}",                            get(handlers::user_asset_handler::get_user_asset)
                                                                    .put(handlers::user_asset_handler::put_custom_asset)
                                                                    .delete(handlers::user_asset_handler::delete_asset))
        .route("/assets/{asset_id}/pairs",                      post(handlers::user_asset_handler::post_asset_pair))
        .route("/assets/{asset_id}/transactions",               get(handlers::user_asset_handler::get_asset_transactions))
        .route("/assets/{asset_id}/{reference_id}",             get(handlers::user_asset_handler::get_user_asset_pair)
                                                                    .delete(handlers::user_asset_handler::delete_asset_pair))
        .route("/assets/{asset_id}/{reference_id}/rates",       get(handlers::user_asset_handler::get_user_asset_pair_rates)
                                                                    .post(handlers::user_asset_handler::post_custom_asset_rates)
                                                                    .delete(handlers::user_asset_handler::delete_asset_pair_rates))
        .route("/assets/{asset_id}/{reference_id}/converted",       get(handlers::user_asset_handler::get_user_asset_pair_converted))
        .route("/assets/{asset_id}/{reference_id}/converted/rates", get(handlers::user_asset_handler::get_user_asset_pair_converted_rates))
        .route("/assets/{asset_id}/{reference_id}/usermetadata", put(handlers::user_asset_handler::put_custom_asset_pair))
        .route("/accounts",                                     get(handlers::accounts_handler::get_accounts)
                                                                    .post(handlers::accounts_handler::add_account))
        .route("/accounts/{account_id}",                        get(handlers::accounts_handler::get_account)
                                                                    .put(handlers::accounts_handler::update_account)
                                                                    .delete(handlers::accounts_handler::delete_account))
        .route("/accounts/{account_id}/hidden",                 put(handlers::accounts_handler::set_account_hidden))
        .route("/accounts/{account_id}/deletion-preview",       get(handlers::accounts_handler::get_account_deletion_preview))
        .route("/accounts/{account_id}/portfolio/history",      get(handlers::account_portfolio_handler::get_account_networth_history))
        .route("/accounts/{account_id}/portfolio/overview",     get(handlers::account_portfolio_handler::get_account_portfolio_overview))
        .route("/accounts/{account_id}/portfolio/assets/{asset_id}/history", get(handlers::account_portfolio_handler::get_account_asset_history))
        .route("/accounts/{account_id}/transactions",           get(handlers::account_portfolio_handler::get_account_transactions))
        .route("/accounts/{account_id}/assets/{asset_id}/transactions", get(handlers::account_portfolio_handler::get_account_asset_transactions))
        .route("/properties",                                   get(handlers::property_handler::get_properties)
                                                                    .post(handlers::property_handler::create_property))
        .route("/properties/{property_id}",                     put(handlers::property_handler::update_property))
        .route("/properties/{property_id}/loans/{account_id}",  put(handlers::property_handler::link_property_loan)
                                                                    .delete(handlers::property_handler::unlink_property_loan))
        .route("/portfolio/overview",                           get(handlers::portfolio_handler::get_portfolio_overview))
        .route("/portfolio/assets/{asset_id}/overview",       get(handlers::portfolio_handler::get_portfolio_asset_overview))
        .route("/portfolio/assets/{asset_id}/history",        get(handlers::portfolio_handler::get_portfolio_asset_history))
        .route("/portfolio/holdings",                           get(handlers::portfolio_handler::get_holdings))
        .route("/portfolio/history",                            get(handlers::portfolio_handler::get_networth_history))
        .route("/held-transactions",                             get(handlers::held_transactions_handler::list_held_transactions))
        .route("/held-transactions/{held_transaction_id}/decision", post(handlers::held_transactions_handler::decide_held_transaction))
        .layer(axum::middleware::from_fn(enforce_user_ownership));

    let session_user_routes = Router::new()
        .route("/base-asset",                                    post(handlers::user_handler::post_base_asset))
        .route("/onboarding",                                    post(handlers::user_handler::post_onboarding))
        .route("/ai-features",                                   post(handlers::user_handler::post_ai_features))
        .route("/",                                              delete(handlers::user_handler::delete_user))
        .route("/ai/conversations",                             post(handlers::ai_conversation_handler::create_conversation)
                                                                    .get(handlers::ai_conversation_handler::list_conversations))
        .route("/ai/conversations/{conversation_id}",          get(handlers::ai_conversation_handler::get_conversation)
                                                                    .delete(handlers::ai_conversation_handler::delete_conversation))
        .route("/ai/conversations/{conversation_id}/messages", get(handlers::ai_conversation_handler::get_messages)
                                                                    .post(handlers::ai_conversation_handler::send_message))
        .route("/ai/conversations/{conversation_id}/retry",    post(handlers::ai_conversation_handler::retry_message))
        .route("/ai/usage",                                    get(handlers::ai_usage_handler::get_usage))
        .route("/ai/quick-upload",                             post(handlers::ai_quick_upload_handler::create_quick_upload)
                                                                    .get(handlers::ai_quick_upload_handler::list_quick_uploads))
        .route("/ai/quick-upload/{quick_upload_id}",           get(handlers::ai_quick_upload_handler::get_quick_upload))
        .route("/ai/quick-upload/{quick_upload_id}/subscribe", get(handlers::ai_quick_upload_handler::subscribe))
        .route("/ai/quick-upload/{quick_upload_id}/message",   post(handlers::ai_quick_upload_handler::send_correction))
        .route("/ai/quick-upload/{quick_upload_id}/complete",  post(handlers::ai_quick_upload_handler::complete))
        .route("/ai/quick-upload/{quick_upload_id}/retry",     post(handlers::ai_quick_upload_handler::retry_quick_upload))
        .route("/ai/quick-upload/{quick_upload_id}/matches",   get(handlers::ai_quick_upload_handler::list_quick_upload_matches))
        .route("/ai/quick-upload/{quick_upload_id}/merge",     post(handlers::ai_quick_upload_handler::merge_quick_upload))
        .route("/files",                                        post(handlers::file_handler::create_file))
        .route("/files/{file_id}",                              get(handlers::file_handler::get_file)
                                                                    .delete(handlers::file_handler::delete_file))
        .route("/files/{file_id}/confirm",                      post(handlers::file_handler::confirm_file))
        .route("/files/{file_id}/url",                          get(handlers::file_handler::get_file_url))
        .route("/files/{file_id}/thumbnail",                    get(handlers::file_handler::get_file_thumbnail))
        .route("/exports",                                       post(handlers::exports_handler::create_export)
                                                                    .get(handlers::exports_handler::list_exports))
        .route("/import-sessions",                               post(handlers::import_session_handler::create_import_session)
                                                                    .get(handlers::import_session_handler::list_import_sessions))
        .route("/import-sessions/{import_session_id}",           get(handlers::import_session_handler::get_import_session)
                                                                    .delete(handlers::import_session_handler::delete_import_session))
        .route("/import-sessions/{import_session_id}/items",     get(handlers::import_session_handler::list_items))
        .route("/import-sessions/{import_session_id}/items/verb", post(handlers::import_session_handler::set_items_verb))
        .route("/import-sessions/{import_session_id}/apply",     post(handlers::import_session_handler::apply_import_session))
        .route("/import-sessions/{import_session_id}/pending",   get(handlers::import_session_handler::list_pending))
        .route("/import-sessions/{import_session_id}/asks/{ask_key}/answer", post(handlers::import_session_handler::answer_ask))
        .route("/import-sessions/{import_session_id}/files",     post(handlers::import_session_handler::attach_files)
                                                                    .get(handlers::import_session_handler::list_files))
        .route("/import-sessions/{import_session_id}/files/{file_id}/retry", post(handlers::import_session_handler::retry_file))
        .route("/import-sessions/{import_session_id}/files/{file_id}/date-order", post(handlers::import_session_handler::read_file_dates))
        .route("/import-sessions/{import_session_id}/classification/retry", post(handlers::import_session_handler::retry_classification))
        .route("/import-sessions/{import_session_id}/files/{file_id}", delete(handlers::import_session_handler::detach_file))
        .route("/connectors/connections",                        post(handlers::connectors_handler::create_connection)
                                                                    .get(handlers::connectors_handler::list_connections))
        .route("/connectors/connections/{connection_id}",        delete(handlers::connectors_handler::revoke_connection))
        .route("/connectors/connections/{connection_id}/oauth/sessions", post(handlers::connectors_handler::create_oauth_session))
        .route("/connectors/connections/{connection_id}/oauth/sessions/{session_id}", put(handlers::connectors_handler::complete_oauth_session))
        .route("/connectors/connections/{connection_id}/accounts", get(handlers::connectors_handler::list_provider_accounts))
        .route("/connectors/connections/{connection_id}/accounts/{provider_account_id}/transactions", get(handlers::connectors_handler::list_provider_account_transactions))
        .route("/connectors/connections/{connection_id}/bindings", post(handlers::connectors_handler::create_binding))
        .route("/connectors/connections/{connection_id}/imports", post(handlers::connectors_handler::create_connector_import))
        .route("/connectors/providers/{provider_kind}/aspsps", get(handlers::connectors_handler::list_aspsps))
        .route("/connectors/bindings",                           get(handlers::connectors_handler::list_bindings))
        .route("/connectors/bindings/{binding_id}",              get(handlers::connectors_handler::get_binding)
                                                                    .put(handlers::connectors_handler::update_binding)
                                                                    .delete(handlers::connectors_handler::delete_binding))
        .route("/connectors/bindings/{binding_id}/sync",         post(handlers::connectors_handler::sync_binding))
        .route("/connectors/bindings/{binding_id}/sync-checkpoint", get(handlers::connectors_handler::get_sync_checkpoint))
        .route("/connectors/bindings/{binding_id}/ingest",       post(handlers::connectors_handler::ingest_transactions))
        .route("/connectors/notifications",                      post(handlers::connectors_handler::capture_notifications))
        .route("/connectors/notifications/settings",             get(handlers::connectors_handler::get_notification_settings)
                                                                    .put(handlers::connectors_handler::update_notification_settings))
        .route("/api-tokens",                                   post(handlers::auth_handler::create_api_token)
                                                                    .get(handlers::auth_handler::list_api_tokens))
        .route("/api-tokens/{token_id}",                        delete(handlers::auth_handler::delete_api_token))
        .layer(axum::middleware::from_fn(enforce_user_ownership));

    let token_routes = Router::new()
        .nest("/api/users/{user_id}", token_user_routes)
        .route("/api/categories",               get(handlers::category_handler::search_categories))
        .route("/api/categories/types",         get(handlers::category_handler::get_category_types))
        .route("/api/accounts/types",           get(handlers::accounts_handler::get_account_types))
        .route("/api/accounts/liquidity-types", get(handlers::accounts_handler::get_account_liquidity_types))
        .route("/api/assets/types",             get(handlers::asset_handler::get_asset_types))
        .route("/api/assets/{asset_id}",        get(handlers::asset_handler::get_asset))
        .route("/api/assets/{asset_id}/{reference_id}",       get(handlers::asset_handler::get_asset_pair))
        .route("/api/assets/{asset_id}/{reference_id}/rates", get(handlers::asset_handler::get_asset_pair_rates))
        .route("/api/assets/{asset_id}/{reference_id}/converted",       get(handlers::asset_handler::get_asset_pair_converted))
        .route("/api/assets/{asset_id}/{reference_id}/converted/rates", get(handlers::asset_handler::get_asset_pair_converted_rates))
        .route("/api/assets",                   get(handlers::asset_handler::search_assets))
        .route("/api/auth/me",                  get(handlers::auth_handler::get_me));

    let session_routes = Router::new()
        .nest("/api/users/{user_id}", session_user_routes)
        .route("/api/auth/logout",              post(handlers::auth_handler::post_logout));

    #[cfg(feature = "noauth")]
    let authenticated_routes = token_routes
        .merge(session_routes)
        .layer(axum::middleware::from_fn(authenticate));
    #[cfg(any(feature = "database", feature = "clerk"))]
    let authenticated_routes = token_routes
        .layer(axum::middleware::from_fn_with_state(state.clone(), authenticate_or_api_token))
        .merge(session_routes.layer(axum::middleware::from_fn_with_state(state.clone(), authenticate)));

    Router::new()
        .route("/api-docs/openapi.json",        get(serve_openapi_json))
        .route("/redoc",                        get(serve_redoc))
        .route("/rapidoc",                      get(serve_rapidoc))
        .route("/api/config",                    get(handlers::config_handler::get_config))
        .route("/connectors/{provider_kind}/callback", get(handlers::connectors_handler::oauth_callback))
        .merge(build_public_auth_routes())
        .merge(authenticated_routes)
        .merge(mcp::router(state.clone()))
        .layer(CatchPanicLayer::custom(crate::errors::handle_panic))
        .layer(build_cors_layer())
        .layer(
            TraceLayer::new_for_http()
                .make_span_with(|request: &axum::http::Request<_>| {
                    // MatchedPath is the low-cardinality route template
                    // ("/api/users/{user_id}/..."); fall back to the raw path
                    // for unrouted requests (404s).
                    let route = request
                        .extensions()
                        .get::<axum::extract::MatchedPath>()
                        .map(axum::extract::MatchedPath::as_str)
                        .unwrap_or_else(|| request.uri().path());
                    let span = tracing::info_span!(
                        "http_request",
                        otel.name = %format!("{} {}", request.method(), route),
                        otel.kind = "server",
                        otel.status_code = tracing::field::Empty,
                        http.request.method = %request.method(),
                        http.route = route,
                        url.path = request.uri().path(),
                        http.response.status_code = tracing::field::Empty,
                    );
                    observability::continue_remote_trace(&span, request.headers());
                    span
                })
                .on_response(
                    |response: &axum::http::Response<_>,
                     _latency: std::time::Duration,
                     span: &tracing::Span| {
                        span.record("http.response.status_code", response.status().as_u16());
                        if response.status().is_server_error() {
                            span.record("otel.status_code", "ERROR");
                        }
                    },
                ),
        )
        .with_state(state)
}

fn build_public_auth_routes() -> Router<AppState> {
    let governor_conf = Arc::new(
        GovernorConfigBuilder::default()
            .per_second(2)
            .burst_size(5)
            .key_extractor(SmartIpKeyExtractor)
            .finish()
            .unwrap(),
    );

    let governor_limiter = governor_conf.limiter().clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(std::time::Duration::from_secs(60));
        governor_limiter.retain_recent();
    });

    Router::new()
        .route(
            "/api/auth",
            post(handlers::auth_handler::post_login_details),
        )
        .route(
            "/api/auth/refresh",
            post(handlers::auth_handler::post_refresh_token),
        )
        .route("/api/users", post(handlers::user_handler::post_user))
        .layer(GovernorLayer::new(governor_conf))
}

fn build_cors_layer() -> CorsLayer {
    let cors = CorsLayer::new()
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION, header::COOKIE]);

    match std::env::var("CORS_ORIGIN").ok() {
        Some(origin) => cors
            .allow_origin(
                origin
                    .parse::<HeaderValue>()
                    .expect("Invalid CORS_ORIGIN value"),
            )
            .allow_credentials(true),
        None => cors.allow_origin(tower_http::cors::Any),
    }
}

async fn serve_openapi_json() -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "application/json; charset=utf-8")],
        build_openapi_json(),
    )
}

async fn serve_redoc() -> Html<String> {
    Html(Redoc::new("/api-docs/openapi.json").to_html())
}

async fn serve_rapidoc() -> Html<String> {
    Html(RapiDoc::new("/api-docs/openapi.json").to_html())
}
