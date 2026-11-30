use sqlx::types::Uuid;

pub enum GetApiTokensParams {
    All { user_id: Uuid },
    ByHash { token_hash: String },
}

impl GetApiTokensParams {
    pub fn all(user_id: Uuid) -> Self {
        Self::All { user_id }
    }

    pub fn by_hash(token_hash: String) -> Self {
        Self::ByHash { token_hash }
    }
}
