use sqlx::types::time::OffsetDateTime;
use sqlx::types::Uuid;

#[derive(Debug, sqlx::FromRow)]
pub struct ApiTokenModel {
    pub id: Uuid,
    pub user_id: Uuid,
    pub name: String,
    pub created_at: OffsetDateTime,
}
