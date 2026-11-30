use super::infra::SharedInfra;
use crate::api::api_tokens::{extract_api_tokens, extract_created_api_token, name_body};
use crate::error::{server_error, ApiError};
use crate::models::{ApiToken, CreatedApiToken};

pub async fn create_api_token(
    infra: &SharedInfra,
    name: &str,
    auth_token: Option<&str>,
) -> Result<CreatedApiToken, ApiError> {
    let resp = infra
        .post(&api_tokens_path(infra)?, &name_body(name), auth_token)
        .await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }
    extract_created_api_token(&resp.body).map_err(|e| ApiError::Parse { reason: e })
}

pub async fn list_api_tokens(
    infra: &SharedInfra,
    auth_token: Option<&str>,
) -> Result<Vec<ApiToken>, ApiError> {
    let resp = infra.get(&api_tokens_path(infra)?, auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }
    extract_api_tokens(&resp.body).map_err(|e| ApiError::Parse { reason: e })
}

pub async fn delete_api_token(
    infra: &SharedInfra,
    token_id: &str,
    auth_token: Option<&str>,
) -> Result<(), ApiError> {
    let path = format!("{}/{token_id}", api_tokens_path(infra)?);
    let resp = infra.delete(&path, auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }
    Ok(())
}

pub fn api_tokens_path(infra: &SharedInfra) -> Result<String, ApiError> {
    let user_id = infra.user_id().ok_or_else(|| ApiError::Parse {
        reason: "no user_id".into(),
    })?;
    Ok(format!("/api/users/{user_id}/api-tokens"))
}
