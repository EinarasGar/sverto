use sea_query::Iden;

pub enum ApiTokensIden {
    Table,
    Id,
    UserId,
    Name,
    TokenHash,
    CreatedAt,
}

impl Iden for ApiTokensIden {
    fn unquoted(&self) -> &str {
        match self {
            Self::Table => "api_tokens",
            Self::Id => "id",
            Self::UserId => "user_id",
            Self::Name => "name",
            Self::TokenHash => "token_hash",
            Self::CreatedAt => "created_at",
        }
    }
}
