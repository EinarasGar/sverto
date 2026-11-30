use serde::{Deserialize, Serialize};

use super::base_models::api_token::IdentifiableApiTokenViewModel;

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct GetApiTokensResponseViewModel {
    pub api_tokens: Vec<IdentifiableApiTokenViewModel>,
}
