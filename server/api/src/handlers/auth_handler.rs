use crate::auth::{AuthenticatedUser, AuthenticatedUserId};
use crate::errors::ApiError;
use crate::extractors::ValidatedJson;
use crate::states::{AuthServiceState, UsersServiceState};
use crate::view_models::api_tokens::{
    create_api_token::{CreateApiTokenRequestViewModel, CreateApiTokenResponseViewModel},
    get_api_tokens::GetApiTokensResponseViewModel,
};
use axum::{extract::Path, http::StatusCode, Json};
use itertools::Itertools;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

#[cfg(feature = "database")]
use crate::view_models::authentication::auth::AuthViewModel;
#[cfg(feature = "database")]
use crate::view_models::authentication::login_details::LoginDetailsViewModel;
#[cfg(feature = "database")]
use crate::view_models::authentication::refresh_token_request::RefreshTokenRequestViewModel;
#[cfg(feature = "database")]
use axum::http::{header, HeaderMap};

#[cfg(feature = "clerk")]
use crate::view_models::authentication::oauth_protected_resource::OAuthProtectedResourceViewModel;
#[cfg(feature = "clerk")]
use business::service_collection::auth_service::AuthService;

use crate::view_models::errors::{AuthResponses, CreateResponses, DeleteResponses, GetResponses};

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct AuthMeViewModel {
    pub user_id: String,
    pub default_asset: Option<DefaultAssetViewModel>,
    pub onboarding_version: i32,
    pub ai_features_enabled: bool,
    pub role: String,
    pub user_metadata: Option<UserMetadataViewModel>,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct DefaultAssetViewModel {
    pub id: i32,
    pub ticker: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct UserMetadataViewModel {
    pub username: String,
    pub image_url: Option<String>,
}

/// Get current user
///
/// Returns the authenticated user's identity, role, and metadata.
#[utoipa::path(
    get,
    path = "/api/auth/me",
    tag = "Authentication",
    responses(
        (status = 200, description = "Current user info", body = AuthMeViewModel),
        AuthResponses
    )
)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn get_me(
    auth: AuthenticatedUser,
    UsersServiceState(users_service): UsersServiceState,
) -> Result<Json<AuthMeViewModel>, ApiError> {
    #[cfg(feature = "clerk")]
    {
        let onboarding = users_service.get_onboarding_info(auth.user_id).await?;
        let default_asset = match (onboarding.default_asset_id, onboarding.default_ticker) {
            (Some(id), Some(ticker)) => Some(DefaultAssetViewModel { id, ticker }),
            _ => None,
        };
        Ok(Json(AuthMeViewModel {
            user_id: auth.user_id.to_string(),
            default_asset,
            onboarding_version: onboarding.onboarding_version,
            ai_features_enabled: onboarding.ai_features_enabled,
            role: format!("{:?}", auth.role),
            user_metadata: None,
        }))
    }
    #[cfg(not(feature = "clerk"))]
    {
        let user = users_service.get_full_user(auth.user_id).await?;
        let default_asset = match (user.default_asset_id, user.default_ticker) {
            (Some(id), Some(ticker)) => Some(DefaultAssetViewModel { id, ticker }),
            _ => None,
        };
        Ok(Json(AuthMeViewModel {
            user_id: user.id.to_string(),
            default_asset,
            onboarding_version: user.onboarding_version,
            ai_features_enabled: user.ai_features_enabled,
            role: format!("{:?}", user.role.role),
            user_metadata: Some(UserMetadataViewModel {
                username: user.username,
                image_url: None,
            }),
        }))
    }
}

/// Authenticate
///
/// Posting login details to this query will return an authentication token used in most of the requests.
/// When the `X-Sverto-Client: native` header is present, the refresh token is returned in the response body instead of a cookie.
#[cfg(feature = "database")]
#[utoipa::path(
    post,
    path = "/api/auth",
    tag = "Authentication",
    request_body (
      content = LoginDetailsViewModel,
    ),
    responses(
        (status = 200, description = "Authentication successful.", body = AuthViewModel),
        AuthResponses
    ),
    params(
        ("X-Sverto-Client" = Option<String>, Header, description = "Set to `native` to receive refresh token in response body instead of cookie")
    )
)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn post_login_details(
    headers: HeaderMap,
    AuthServiceState(auth_service): AuthServiceState,
    ValidatedJson(params): ValidatedJson<LoginDetailsViewModel>,
) -> Result<(HeaderMap, Json<AuthViewModel>), ApiError> {
    let auth = auth_service
        .get_auth_token(params.username, params.password)
        .await
        .map_err(|_| ApiError::Unauthorized)?;

    let claims = auth_service.verify_auth_token(auth.clone())?;
    let (raw_refresh, expires_at) = auth_service
        .create_refresh_token(claims.sub)
        .await
        .map_err(ApiError::Internal)?;

    let is_native = headers
        .get("x-sverto-client")
        .map(|v| v == "native")
        .unwrap_or(false);

    let mut headers_out = HeaderMap::new();
    let return_model = if is_native {
        AuthViewModel {
            token: auth,
            refresh_token: Some(raw_refresh),
        }
    } else {
        headers_out.insert(
            header::SET_COOKIE,
            build_refresh_cookie(&raw_refresh, expires_at)
                .parse()
                .unwrap(),
        );
        AuthViewModel {
            token: auth,
            refresh_token: None,
        }
    };
    Ok((headers_out, Json(return_model)))
}

#[cfg(feature = "database")]
fn build_refresh_cookie(raw_token: &str, expires_at: time::OffsetDateTime) -> String {
    let max_age = (expires_at - time::OffsetDateTime::now_utc())
        .whole_seconds()
        .max(0);
    let secure = std::env::var("COOKIE_SECURE")
        .map(|v| v == "true")
        .unwrap_or(false);
    let mut cookie = format!(
        "refresh_token={}; HttpOnly; SameSite=Lax; Path=/api/auth; Max-Age={}",
        raw_token, max_age
    );
    if secure {
        cookie.push_str("; Secure");
    }
    cookie
}

#[cfg(feature = "database")]
fn clear_refresh_cookie() -> String {
    let secure = std::env::var("COOKIE_SECURE")
        .map(|v| v == "true")
        .unwrap_or(false);
    let mut cookie =
        "refresh_token=; HttpOnly; SameSite=Lax; Path=/api/auth; Max-Age=0".to_string();
    if secure {
        cookie.push_str("; Secure");
    }
    cookie
}

#[cfg(feature = "database")]
fn extract_refresh_token_from_cookie(headers: &HeaderMap) -> Option<String> {
    headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|s| s.split(';'))
        .map(|s| s.trim())
        .find_map(|cookie| cookie.strip_prefix("refresh_token=").map(|v| v.to_string()))
}

/// Refresh access token
///
/// Uses the httpOnly refresh_token cookie to issue a new access token and rotate the refresh token.
/// Native clients may instead send the refresh token in the request body.
#[cfg(feature = "database")]
#[utoipa::path(
    post,
    path = "/api/auth/refresh",
    tag = "Authentication",
    request_body(
        content = Option<RefreshTokenRequestViewModel>,
        description = "Optional body for native clients; cookie is used when body is absent"
    ),
    responses(
        (status = 200, description = "Token refreshed successfully.", body = AuthViewModel),
        AuthResponses
    ),
    params(
        ("X-Sverto-Client" = Option<String>, Header, description = "Set to `native` to receive refresh token in response body instead of cookie")
    )
)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn post_refresh_token(
    headers: HeaderMap,
    AuthServiceState(auth_service): AuthServiceState,
    body: Option<Json<RefreshTokenRequestViewModel>>,
) -> Result<(HeaderMap, Json<AuthViewModel>), ApiError> {
    let from_body = extract_refresh_token_from_cookie(&headers).is_none();
    let raw_token = extract_refresh_token_from_cookie(&headers)
        .or_else(|| body.map(|b| b.0.refresh_token))
        .ok_or(ApiError::Unauthorized)?;

    let (access_token, new_raw_token, new_expires_at) = auth_service
        .validate_and_rotate(&raw_token)
        .await
        .map_err(ApiError::from_anyhow)?;

    let mut response_headers = HeaderMap::new();
    let return_model = if from_body {
        AuthViewModel {
            token: access_token,
            refresh_token: Some(new_raw_token),
        }
    } else {
        response_headers.insert(
            header::SET_COOKIE,
            build_refresh_cookie(&new_raw_token, new_expires_at)
                .parse()
                .unwrap(),
        );
        AuthViewModel {
            token: access_token,
            refresh_token: None,
        }
    };

    Ok((response_headers, Json(return_model)))
}

/// Refresh access token (Clerk)
///
/// Refresh endpoint is not available when using Clerk authentication.
#[cfg(feature = "clerk")]
#[utoipa::path(
    post,
    path = "/api/auth/refresh",
    tag = "Authentication",
    responses(
        (status = 404, description = "Not available under Clerk authentication."),
        AuthResponses
    )
)]
pub async fn post_refresh_token() -> Result<Json<serde_json::Value>, ApiError> {
    Err(ApiError::NotFound(
        "Refresh endpoint is not available when using Clerk authentication".to_string(),
    ))
}

/// Refresh access token (No-auth)
///
/// Refresh endpoint is not available when authentication is disabled.
#[cfg(feature = "noauth")]
#[utoipa::path(
    post,
    path = "/api/auth/refresh",
    tag = "Authentication",
    responses(
        (status = 404, description = "Not available when authentication is disabled."),
        AuthResponses
    )
)]
pub async fn post_refresh_token() -> Result<Json<serde_json::Value>, ApiError> {
    Err(ApiError::NotFound(
        "Refresh endpoint is not available when authentication is disabled".to_string(),
    ))
}

/// Logout
///
/// Revokes all refresh tokens for the authenticated user and clears the refresh token cookie.
/// Native clients may send the refresh token in the request body for API symmetry.
#[cfg(feature = "database")]
#[utoipa::path(
    post,
    path = "/api/auth/logout",
    tag = "Authentication",
    request_body(
        content = Option<RefreshTokenRequestViewModel>,
        description = "Optional body for native clients"
    ),
    responses(
        (status = 200, description = "Logged out successfully."),
        AuthResponses
    ),
    params(
        ("X-Sverto-Client" = Option<String>, Header, description = "Set to `native` to skip cookie clearing")
    )
)]
#[tracing::instrument(level = "info", skip_all)]
pub async fn post_logout(
    headers: HeaderMap,
    auth: AuthenticatedUser,
    AuthServiceState(auth_service): AuthServiceState,
    body: Option<Json<RefreshTokenRequestViewModel>>,
) -> Result<(HeaderMap, Json<serde_json::Value>), ApiError> {
    auth_service
        .revoke_all_refresh_tokens(auth.user_id)
        .await
        .map_err(ApiError::Internal)?;

    let from_body = extract_refresh_token_from_cookie(&headers).is_none() && body.is_some();

    let mut headers_out = HeaderMap::new();
    if !from_body {
        headers_out.insert(header::SET_COOKIE, clear_refresh_cookie().parse().unwrap());
    }

    Ok((
        headers_out,
        Json(serde_json::json!({"message": "Logged out"})),
    ))
}

/// Logout (Clerk)
///
/// Logout endpoint is not available when using Clerk authentication.
#[cfg(feature = "clerk")]
#[utoipa::path(
    post,
    path = "/api/auth/logout",
    tag = "Authentication",
    responses(
        (status = 404, description = "Not available under Clerk authentication."),
        AuthResponses
    )
)]
pub async fn post_logout() -> Result<Json<serde_json::Value>, ApiError> {
    Err(ApiError::NotFound(
        "Logout endpoint is not available when using Clerk authentication".to_string(),
    ))
}

/// Logout (No-auth)
///
/// Logout endpoint is not available when authentication is disabled.
#[cfg(feature = "noauth")]
#[utoipa::path(
    post,
    path = "/api/auth/logout",
    tag = "Authentication",
    responses(
        (status = 404, description = "Not available when authentication is disabled."),
        AuthResponses
    )
)]
pub async fn post_logout() -> Result<Json<serde_json::Value>, ApiError> {
    Err(ApiError::NotFound(
        "Logout endpoint is not available when authentication is disabled".to_string(),
    ))
}

/// Authenticate (Clerk)
///
/// Login endpoint is not available when using Clerk authentication. Login is handled client-side.
#[cfg(feature = "clerk")]
#[utoipa::path(
    post,
    path = "/api/auth",
    tag = "Authentication",
    responses(
        (status = 404, description = "Not available under Clerk authentication."),
        AuthResponses
    )
)]
pub async fn post_login_details() -> Result<Json<serde_json::Value>, ApiError> {
    Err(ApiError::NotFound(
        "Login endpoint is not available when using Clerk authentication".to_string(),
    ))
}

/// Authenticate (No-auth)
///
/// Login endpoint is not available when authentication is disabled.
#[cfg(feature = "noauth")]
#[utoipa::path(
    post,
    path = "/api/auth",
    tag = "Authentication",
    responses(
        (status = 404, description = "Not available when authentication is disabled."),
        AuthResponses
    )
)]
pub async fn post_login_details() -> Result<Json<serde_json::Value>, ApiError> {
    Err(ApiError::NotFound(
        "Login endpoint is not available when authentication is disabled".to_string(),
    ))
}

#[cfg(feature = "clerk")]
#[tracing::instrument(level = "info", skip_all)]
pub async fn get_oauth_protected_resource(
) -> Result<Json<OAuthProtectedResourceViewModel>, ApiError> {
    let resource = AuthService::oauth_protected_resource()?;
    Ok(Json(resource.into()))
}

#[derive(Deserialize)]
pub(crate) struct ApiTokenIdPath {
    token_id: Uuid,
}

/// Create API Token
///
/// Creates a token for calling the API and the MCP endpoint without a login session. The token
/// itself is returned only in this response.
#[utoipa::path(
    post,
    path = "/api/users/{user_id}/api-tokens",
    tag = "API Tokens",
    responses(
        (status = 201, description = "API token created.", body = CreateApiTokenResponseViewModel),
        CreateResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
    ),
    request_body(content = CreateApiTokenRequestViewModel),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn create_api_token(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    auth: AuthenticatedUser,
    AuthServiceState(service): AuthServiceState,
    ValidatedJson(request): ValidatedJson<CreateApiTokenRequestViewModel>,
) -> Result<(StatusCode, Json<CreateApiTokenResponseViewModel>), ApiError> {
    // An admin may act on another user's routes, but a token minted that way
    // would keep working after the admin role is gone.
    if auth.user_id != user_id {
        return Err(ApiError::Forbidden);
    }

    let created = service
        .create_api_token(user_id, request.name.into_inner())
        .await?;
    Ok((StatusCode::CREATED, Json(created.into())))
}

/// Get API Tokens
///
/// Lists the user's API tokens, newest first. The tokens themselves are never returned.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/api-tokens",
    tag = "API Tokens",
    responses(
        (status = 200, description = "API tokens retrieved successfully.", body = GetApiTokensResponseViewModel),
        GetResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn list_api_tokens(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AuthServiceState(service): AuthServiceState,
) -> Result<Json<GetApiTokensResponseViewModel>, ApiError> {
    let tokens = service.list_api_tokens(user_id).await?;
    Ok(Json(GetApiTokensResponseViewModel {
        api_tokens: tokens.into_iter().map_into().collect(),
    }))
}

/// Delete API Token
///
/// Revokes an API token. Requests using it are rejected from then on.
#[utoipa::path(
    delete,
    path = "/api/users/{user_id}/api-tokens/{token_id}",
    tag = "API Tokens",
    responses(
        (status = 204, description = "API token deleted successfully."),
        DeleteResponses
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("token_id" = Uuid, Path, description = "Unique identifier of the API token."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, token_id = %token_id))]
pub async fn delete_api_token(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(ApiTokenIdPath { token_id }): Path<ApiTokenIdPath>,
    AuthServiceState(service): AuthServiceState,
) -> Result<StatusCode, ApiError> {
    service
        .delete_api_token(user_id, token_id)
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(StatusCode::NO_CONTENT)
}
