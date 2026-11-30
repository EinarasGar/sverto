use sea_query::*;
use sea_query_sqlx::SqlxBinder;
use sqlx::types::Uuid;

use crate::idens::api_token_idens::ApiTokensIden;
use crate::query_params::get_api_tokens_params::GetApiTokensParams;

use super::DbQueryWithValues;

#[macros::named_query]
pub fn get_api_tokens(params: GetApiTokensParams) -> DbQueryWithValues {
    let mut query = Query::select();
    query
        .column(ApiTokensIden::Id)
        .column(ApiTokensIden::UserId)
        .column(ApiTokensIden::Name)
        .column(ApiTokensIden::CreatedAt)
        .from(ApiTokensIden::Table)
        .order_by(ApiTokensIden::CreatedAt, Order::Desc);

    match params {
        GetApiTokensParams::All { user_id } => {
            query.and_where(Expr::col(ApiTokensIden::UserId).eq(user_id));
        }
        GetApiTokensParams::ByHash { token_hash } => {
            query.and_where(Expr::col(ApiTokensIden::TokenHash).eq(token_hash));
        }
    }

    query.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn insert_api_token(user_id: Uuid, name: String, token_hash: String) -> DbQueryWithValues {
    Query::insert()
        .into_table(ApiTokensIden::Table)
        .columns([
            ApiTokensIden::UserId,
            ApiTokensIden::Name,
            ApiTokensIden::TokenHash,
        ])
        .values_panic([user_id.into(), name.into(), token_hash.into()])
        .returning(Query::returning().columns([
            ApiTokensIden::Id,
            ApiTokensIden::UserId,
            ApiTokensIden::Name,
            ApiTokensIden::CreatedAt,
        ]))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_api_token(user_id: Uuid, token_id: Uuid) -> DbQueryWithValues {
    Query::delete()
        .from_table(ApiTokensIden::Table)
        .and_where(Expr::col(ApiTokensIden::Id).eq(token_id))
        .and_where(Expr::col(ApiTokensIden::UserId).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
