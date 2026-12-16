use sqlx::types::Uuid;

#[derive(Debug, sqlx::FromRow)]
pub struct EmbeddingModelStateModel {
    pub model: String,
    pub complete: bool,
}

#[derive(Debug, sqlx::FromRow)]
pub struct QueuedCategoryModel {
    pub id: i32,
    pub category: Option<String>,
    pub category_type_name: Option<String>,
}

#[derive(Debug, sqlx::FromRow)]
pub struct QueuedAssetModel {
    pub id: i32,
    pub asset_name: Option<String>,
    pub ticker: Option<String>,
}

#[derive(Debug, sqlx::FromRow)]
pub struct QueuedDescriptionModel {
    pub id: Uuid,
    pub description: Option<String>,
}
