use dal::models::api_token_models::ApiTokenModel;
use time::OffsetDateTime;
use uuid::Uuid;

pub struct ApiTokenDto {
    pub id: Uuid,
    pub name: String,
    pub created_at: OffsetDateTime,
}

impl From<ApiTokenModel> for ApiTokenDto {
    fn from(model: ApiTokenModel) -> Self {
        Self {
            id: model.id,
            name: model.name,
            created_at: model.created_at,
        }
    }
}

pub struct CreatedApiTokenDto {
    pub token: ApiTokenDto,
    pub secret: String,
}
