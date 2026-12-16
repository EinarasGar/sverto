use sea_query::Iden;

#[allow(dead_code)]
pub enum EmbeddingModelStateIden {
    Table,
    Id,
    Model,
    Complete,
    UpdatedAt,
}

impl Iden for EmbeddingModelStateIden {
    fn unquoted(&self) -> &str {
        match self {
            Self::Table => "embedding_model_state",
            Self::Id => "id",
            Self::Model => "model",
            Self::Complete => "complete",
            Self::UpdatedAt => "updated_at",
        }
    }
}

#[allow(dead_code)]
pub enum EmbeddingRebuildQueueIden {
    Table,
    Kind,
    IntId,
    UuidId,
}

impl Iden for EmbeddingRebuildQueueIden {
    fn unquoted(&self) -> &str {
        match self {
            Self::Table => "embedding_rebuild_queue",
            Self::Kind => "kind",
            Self::IntId => "int_id",
            Self::UuidId => "uuid_id",
        }
    }
}
