use std::sync::Arc;

use axum::extract::FromRef;
use axum::http::request::Parts;
use axum::Router;
use business::service_collection::ai_tool_service::AiToolService;
use rmcp::model::{
    CallToolRequestParams, CallToolResponse, CallToolResult, ContentBlock, Implementation,
    ListToolsResult, PaginatedRequestParams, ServerCapabilities, ServerConfig, Tool,
    ToolAnnotations,
};
use rmcp::service::RequestContext;
use rmcp::transport::streamable_http_server::session::never::NeverSessionManager;
use rmcp::transport::streamable_http_server::{StreamableHttpServerConfig, StreamableHttpService};
use rmcp::{ErrorData, RoleServer, ServerHandler};
use uuid::Uuid;

use crate::auth::AuthenticatedUser;
use crate::states::AppState;

pub(crate) fn router(state: AppState) -> Router<AppState> {
    #[cfg(feature = "noauth")]
    let authentication = axum::middleware::from_fn(crate::auth_middleware::authenticate);
    #[cfg(feature = "database")]
    let authentication = axum::middleware::from_fn_with_state(
        state.clone(),
        crate::auth_middleware::authenticate_or_api_token,
    );
    #[cfg(feature = "clerk")]
    let authentication = axum::middleware::from_fn_with_state(
        state.clone(),
        crate::auth_middleware::authenticate_mcp,
    );

    let service = StreamableHttpService::new(
        move || {
            Ok(McpServer {
                state: state.clone(),
            })
        },
        Arc::new(NeverSessionManager::default()),
        // The Host allowlist protects loopback-only servers from DNS rebinding;
        // this endpoint is served on a public hostname behind bearer auth.
        StreamableHttpServerConfig::default()
            .with_legacy_session_mode(false)
            .with_json_response(true)
            .disable_allowed_hosts(),
    );
    let router = Router::new()
        .route_service("/mcp", service)
        .layer(authentication);

    #[cfg(feature = "clerk")]
    let router = router.route(
        "/.well-known/oauth-protected-resource/mcp",
        axum::routing::get(crate::handlers::auth_handler::get_oauth_protected_resource),
    );

    router
}

struct McpServer {
    state: AppState,
}

impl ServerHandler for McpServer {
    fn get_info(&self) -> ServerConfig {
        ServerConfig::new(ServerCapabilities::builder().enable_tools().build())
            .with_server_info(Implementation::new("sverto", env!("CARGO_PKG_VERSION")))
            .with_instructions(AiToolService::instructions())
    }

    #[tracing::instrument(level = "info", skip_all)]
    async fn list_tools(
        &self,
        _request: Option<PaginatedRequestParams>,
        context: RequestContext<RoleServer>,
    ) -> Result<ListToolsResult, ErrorData> {
        let user_id = authenticated_user_id(&context)?;
        let tools = AiToolService::from_ref(&self.state).list_tools(user_id);

        Ok(ListToolsResult::with_all_items(
            tools
                .into_iter()
                .map(|tool| {
                    let input_schema = match tool.parameters {
                        serde_json::Value::Object(schema) => schema,
                        _ => Default::default(),
                    };
                    Tool::new(tool.name, tool.description, input_schema)
                        .with_annotations(ToolAnnotations::new().read_only(tool.read_only))
                })
                .collect(),
        ))
    }

    #[tracing::instrument(level = "info", skip_all, fields(tool = %request.name))]
    async fn call_tool(
        &self,
        request: CallToolRequestParams,
        context: RequestContext<RoleServer>,
    ) -> Result<CallToolResponse, ErrorData> {
        let user_id = authenticated_user_id(&context)?;
        let args = serde_json::Value::Object(request.arguments.unwrap_or_default()).to_string();

        let result = AiToolService::from_ref(&self.state)
            .call_tool(user_id, &request.name, args)
            .await
            .map_err(internal_error)?;
        let content = vec![ContentBlock::text(result.text)];
        Ok(match result.is_error {
            true => CallToolResult::error(content),
            false => CallToolResult::success(content),
        }
        .into())
    }
}

fn authenticated_user_id(context: &RequestContext<RoleServer>) -> Result<Uuid, ErrorData> {
    context
        .extensions
        .get::<Parts>()
        .and_then(|parts| parts.extensions.get::<AuthenticatedUser>())
        .map(|user| user.user_id)
        .ok_or_else(|| ErrorData::invalid_request("Request is not authenticated", None))
}

fn internal_error(error: anyhow::Error) -> ErrorData {
    tracing::error!(error = ?error, error.type = "internal", "MCP request failed with internal error");
    ErrorData::internal_error("An internal server error occurred.", None)
}
