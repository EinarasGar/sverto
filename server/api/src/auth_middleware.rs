use axum::{
    extract::{Path, Request},
    middleware::Next,
    response::Response,
};
use std::collections::HashMap;

use crate::auth::{extract_path_user_id, AuthenticatedUser, AuthenticatedUserId};
use crate::errors::ApiError;

#[cfg(any(feature = "database", feature = "clerk"))]
use axum::extract::State;

#[cfg(any(feature = "database", feature = "clerk"))]
use crate::states::AppState;

// ---------------------------------------------------------------------------
// authenticate — global middleware that validates the token and inserts
// AuthenticatedUser into request extensions. Applied to all non-public routes.
// ---------------------------------------------------------------------------

#[cfg(feature = "noauth")]
pub async fn authenticate(mut request: Request, next: Next) -> Result<Response, ApiError> {
    use uuid::Uuid;
    request.extensions_mut().insert(AuthenticatedUser {
        user_id: Uuid::nil(),
        username: None,
    });
    Ok(next.run(request).await)
}

#[cfg(feature = "database")]
pub async fn authenticate(
    State(state): State<AppState>,
    request: Request,
    next: Next,
) -> Result<Response, ApiError> {
    use crate::auth::extract_database_claims;

    if api_token_secret(&request).is_some() {
        return Err(ApiError::Forbidden);
    }

    let (mut parts, body) = request.into_parts();
    let claims = extract_database_claims(&mut parts, &state).await?;

    parts.extensions.insert(AuthenticatedUser {
        user_id: claims.sub,
        role: claims.role,
        username: Some(claims.username),
    });

    let request = Request::from_parts(parts, body);
    Ok(next.run(request).await)
}

#[cfg(feature = "clerk")]
pub async fn authenticate(
    State(state): State<AppState>,
    request: Request,
    next: Next,
) -> Result<Response, ApiError> {
    use crate::auth::extract_clerk_claims;

    if api_token_secret(&request).is_some() {
        return Err(ApiError::Forbidden);
    }

    let (mut parts, body) = request.into_parts();
    let claims = extract_clerk_claims(&mut parts, &state).await?;

    parts.extensions.insert(AuthenticatedUser {
        user_id: claims.sub,
        role: claims.role,
        username: Some(claims.username),
    });

    let request = Request::from_parts(parts, body);
    Ok(next.run(request).await)
}

// ---------------------------------------------------------------------------
// authenticate_or_api_token — for routes an API token may call. A bearer with
// the API token prefix is resolved to its owner; anything else is a session.
// ---------------------------------------------------------------------------

#[cfg(any(feature = "database", feature = "clerk"))]
pub async fn authenticate_or_api_token(
    State(state): State<AppState>,
    mut request: Request,
    next: Next,
) -> Result<Response, ApiError> {
    match api_token_secret(&request) {
        Some(secret) => {
            let user = api_token_user(&state, &secret).await?;
            request.extensions_mut().insert(user);
            Ok(next.run(request).await)
        }
        None => authenticate(State(state), request, next).await,
    }
}

#[cfg(any(feature = "database", feature = "clerk"))]
fn api_token_secret(request: &Request) -> Option<String> {
    use business::service_collection::auth_service::AuthService;

    let (scheme, bearer) = request
        .headers()
        .get(axum::http::header::AUTHORIZATION)?
        .to_str()
        .ok()?
        .split_once(' ')?;
    let bearer = bearer.trim_start();
    (scheme.eq_ignore_ascii_case("bearer") && AuthService::is_api_token(bearer))
        .then(|| bearer.to_string())
}

// An API token acts as its owner and never as an admin, so it cannot reach
// another user's routes through the admin bypass in `enforce_user_ownership`.
#[cfg(any(feature = "database", feature = "clerk"))]
async fn api_token_user(state: &AppState, secret: &str) -> Result<AuthenticatedUser, ApiError> {
    use axum::extract::FromRef;
    use business::dtos::user_role_dto::UserRoleEnumDto;
    use business::service_collection::auth_service::AuthService;

    let user_id = AuthService::from_ref(state)
        .resolve_api_token_user(secret)
        .await?
        .ok_or(ApiError::Unauthorized)?;
    Ok(AuthenticatedUser {
        user_id,
        role: UserRoleEnumDto::User,
        username: None,
    })
}

#[cfg(feature = "clerk")]
pub async fn authenticate_mcp(
    State(state): State<AppState>,
    request: Request,
    next: Next,
) -> Result<Response, ApiError> {
    use axum::http::{header, HeaderValue};
    use axum::response::IntoResponse;
    use business::service_collection::auth_service::AuthService;

    use crate::auth::extract_clerk_oauth_claims;

    let api_token = api_token_secret(&request);
    let (mut parts, body) = request.into_parts();
    let token_sent = parts.headers.contains_key(header::AUTHORIZATION);

    let user = match api_token {
        Some(secret) => api_token_user(&state, &secret).await,
        None => extract_clerk_oauth_claims(&mut parts, &state)
            .await
            .map(|claims| AuthenticatedUser {
                user_id: claims.sub,
                role: claims.role,
                username: Some(claims.username),
            }),
    };
    let user = match user {
        Ok(user) => user,
        Err(ApiError::Unauthorized) => {
            let resource = AuthService::oauth_protected_resource()?;
            let mut challenge = format!("Bearer resource_metadata=\"{}\"", resource.metadata_url);
            if token_sent {
                challenge.push_str(", error=\"invalid_token\"");
            }
            let mut response = ApiError::Unauthorized.into_response();
            response.headers_mut().insert(
                header::WWW_AUTHENTICATE,
                HeaderValue::from_str(&challenge).map_err(anyhow::Error::from)?,
            );
            return Ok(response);
        }
        Err(error) => return Err(error),
    };

    parts.extensions.insert(user);
    let request = Request::from_parts(parts, body);
    Ok(next.run(request).await)
}

// ---------------------------------------------------------------------------
// enforce_user_ownership — applied to user-scoped routes nested under
// /api/users/{user_id}. Reads the already-authenticated user from extensions,
// validates the path user_id matches, and inserts AuthenticatedUserId.
// ---------------------------------------------------------------------------

pub async fn enforce_user_ownership(request: Request, next: Next) -> Result<Response, ApiError> {
    use axum::RequestPartsExt;

    let (mut parts, body) = request.into_parts();

    let Path(paths) = parts
        .extract::<Path<HashMap<String, String>>>()
        .await
        .map_err(|_| ApiError::BadRequest("Invalid path parameters".to_string()))?;
    let path_user_id = extract_path_user_id(&paths)?;

    #[cfg(any(feature = "database", feature = "clerk"))]
    {
        use business::dtos::user_role_dto::UserRoleEnumDto;

        let auth_user = parts
            .extensions
            .get::<AuthenticatedUser>()
            .ok_or(ApiError::Unauthorized)?;
        if auth_user.role != UserRoleEnumDto::Admin && path_user_id != auth_user.user_id {
            return Err(ApiError::Forbidden);
        }
    }

    parts.extensions.insert(AuthenticatedUserId(path_user_id));
    let request = Request::from_parts(parts, body);
    Ok(next.run(request).await)
}
