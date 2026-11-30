use shared::view_models::api_tokens::base_models::api_token::IdentifiableApiTokenViewModel;
use shared::view_models::api_tokens::create_api_token::CreateApiTokenResponseViewModel;
use shared::view_models::api_tokens::get_api_tokens::GetApiTokensResponseViewModel;
use time::format_description::well_known::Rfc3339;

use crate::models::{ApiToken, CreatedApiToken};

pub fn extract_created_api_token(body: &str) -> Result<CreatedApiToken, String> {
    let vm: CreateApiTokenResponseViewModel =
        serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(CreatedApiToken {
        token: api_token_from(vm.token)?,
        secret: vm.secret,
    })
}

pub fn extract_api_tokens(body: &str) -> Result<Vec<ApiToken>, String> {
    let resp: GetApiTokensResponseViewModel =
        serde_json::from_str(body).map_err(|e| e.to_string())?;
    resp.api_tokens.into_iter().map(api_token_from).collect()
}

pub fn name_body(name: &str) -> String {
    serde_json::json!({ "name": name }).to_string()
}

fn api_token_from(vm: IdentifiableApiTokenViewModel) -> Result<ApiToken, String> {
    Ok(ApiToken {
        id: vm.id.to_string(),
        name: vm.name,
        created_at: vm.created_at.format(&Rfc3339).map_err(|e| e.to_string())?,
    })
}
