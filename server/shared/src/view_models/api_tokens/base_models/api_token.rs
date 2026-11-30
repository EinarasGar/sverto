use serde::{Deserialize, Serialize};
use time::{serde::rfc3339, OffsetDateTime};
use uuid::Uuid;

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct IdentifiableApiTokenViewModel {
    pub id: Uuid,
    pub name: String,
    #[serde(with = "rfc3339")]
    pub created_at: OffsetDateTime,
}

#[cfg(feature = "backend")]
impl From<business::dtos::api_token_dto::ApiTokenDto> for IdentifiableApiTokenViewModel {
    fn from(dto: business::dtos::api_token_dto::ApiTokenDto) -> Self {
        Self {
            id: dto.id,
            name: dto.name,
            created_at: dto.created_at,
        }
    }
}
