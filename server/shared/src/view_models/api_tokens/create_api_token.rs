use serde::{Deserialize, Serialize};

use super::base_models::api_token::IdentifiableApiTokenViewModel;
use super::base_models::api_token_name::ApiTokenName;

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CreateApiTokenRequestViewModel {
    pub name: ApiTokenName,
}

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CreateApiTokenResponseViewModel {
    #[serde(flatten)]
    pub token: IdentifiableApiTokenViewModel,
    /// The token itself. Returned only here; the server keeps a hash.
    pub secret: String,
}

#[cfg(feature = "backend")]
impl From<business::dtos::api_token_dto::CreatedApiTokenDto> for CreateApiTokenResponseViewModel {
    fn from(dto: business::dtos::api_token_dto::CreatedApiTokenDto) -> Self {
        Self {
            token: dto.token.into(),
            secret: dto.secret,
        }
    }
}
