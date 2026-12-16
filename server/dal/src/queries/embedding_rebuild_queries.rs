use pgvector::Vector;
use sea_query::{
    Alias, Cond, Expr, ExprTrait, Func, IntoIden, IntoTableRef, OnConflict, Order,
    PostgresQueryBuilder, Query, SelectStatement,
};
use sea_query_sqlx::SqlxBinder;
use sqlx::types::Uuid;

use crate::idens::asset_idens::AssetsIden;
use crate::idens::embedding_rebuild_idens::{EmbeddingModelStateIden, EmbeddingRebuildQueueIden};
use crate::idens::transaction_idens::{
    TransactionCategoriesIden, TransactionCategoryTypeIden, TransactionDescriptionsIden,
    TransactionGroupIden, TransactionIden,
};
use crate::idens::user_idens::UsersIden;

use super::DbQueryWithValues;

pub const QUEUE_KIND_CATEGORY: &str = "category";
pub const QUEUE_KIND_ASSET: &str = "asset";
pub const QUEUE_KIND_GROUP: &str = "group";
pub const QUEUE_KIND_TRANSACTION: &str = "transaction";

// Serialises rebuilds started by several workers; released when the transaction ends.
#[macros::named_query]
pub fn lock_embedding_rebuild() -> DbQueryWithValues {
    Query::select()
        .expr(Expr::cust(
            "pg_advisory_xact_lock(hashtext('embedding_rebuild_queue'))",
        ))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_embedding_model_state() -> DbQueryWithValues {
    Query::select()
        .columns([
            EmbeddingModelStateIden::Model,
            EmbeddingModelStateIden::Complete,
        ])
        .from(EmbeddingModelStateIden::Table)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn set_embedding_model_state(model: String, complete: bool) -> DbQueryWithValues {
    Query::insert()
        .into_table(EmbeddingModelStateIden::Table)
        .columns([
            EmbeddingModelStateIden::Id,
            EmbeddingModelStateIden::Model,
            EmbeddingModelStateIden::Complete,
        ])
        .values_panic([true.into(), model.into(), complete.into()])
        .on_conflict(
            OnConflict::column(EmbeddingModelStateIden::Id)
                .update_columns([
                    EmbeddingModelStateIden::Model,
                    EmbeddingModelStateIden::Complete,
                ])
                .value(
                    EmbeddingModelStateIden::UpdatedAt,
                    Expr::current_timestamp(),
                )
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn complete_embedding_model_state() -> DbQueryWithValues {
    Query::update()
        .table(EmbeddingModelStateIden::Table)
        .value(EmbeddingModelStateIden::Complete, true)
        .value(
            EmbeddingModelStateIden::UpdatedAt,
            Expr::current_timestamp(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn clear_embedding_rebuild_queue() -> DbQueryWithValues {
    Query::delete()
        .from_table(EmbeddingRebuildQueueIden::Table)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn count_embedding_rebuild_queue() -> DbQueryWithValues {
    Query::select()
        .expr(Func::count(Expr::col(EmbeddingRebuildQueueIden::Kind)))
        .from(EmbeddingRebuildQueueIden::Table)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

fn ai_enabled() -> sea_query::SimpleExpr {
    Expr::col((UsersIden::Table, UsersIden::AiFeaturesEnabled)).eq(true)
}

fn queue_rows(id_column: EmbeddingRebuildQueueIden, ids: SelectStatement) -> DbQueryWithValues {
    Query::insert()
        .into_table(EmbeddingRebuildQueueIden::Table)
        .columns([EmbeddingRebuildQueueIden::Kind, id_column])
        .select_from(ids)
        .expect("the select yields one value per inserted column")
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

/// Built-in categories are always queued: they ship with vectors from the default model.
#[macros::named_query]
pub fn queue_category_embeddings() -> DbQueryWithValues {
    let ids = Query::select()
        .expr(Expr::val(QUEUE_KIND_CATEGORY))
        .column((
            TransactionCategoriesIden::Table,
            TransactionCategoriesIden::Id,
        ))
        .from(TransactionCategoriesIden::Table)
        .left_join(
            UsersIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id)).equals((
                TransactionCategoriesIden::Table,
                TransactionCategoriesIden::UserId,
            )),
        )
        .cond_where(
            Cond::any()
                .add(
                    Expr::col((
                        TransactionCategoriesIden::Table,
                        TransactionCategoriesIden::UserId,
                    ))
                    .is_null(),
                )
                .add(
                    Expr::col((
                        TransactionCategoriesIden::Table,
                        TransactionCategoriesIden::Embedding,
                    ))
                    .is_not_null()
                    .and(ai_enabled()),
                ),
        )
        .to_owned();
    queue_rows(EmbeddingRebuildQueueIden::IntId, ids)
}

#[macros::named_query]
pub fn queue_asset_embeddings() -> DbQueryWithValues {
    let ids = Query::select()
        .expr(Expr::val(QUEUE_KIND_ASSET))
        .column((AssetsIden::Table, AssetsIden::Id))
        .from(AssetsIden::Table)
        .left_join(
            UsersIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id))
                .equals((AssetsIden::Table, AssetsIden::UserId)),
        )
        .and_where(Expr::col((AssetsIden::Table, AssetsIden::Embedding)).is_not_null())
        .cond_where(
            Cond::any()
                .add(Expr::col((AssetsIden::Table, AssetsIden::UserId)).is_null())
                .add(ai_enabled()),
        )
        .to_owned();
    queue_rows(EmbeddingRebuildQueueIden::IntId, ids)
}

#[macros::named_query]
pub fn queue_group_embeddings() -> DbQueryWithValues {
    let owner_has_ai = Query::select()
        .expr(Expr::val(1))
        .from(TransactionIden::Table)
        .inner_join(
            UsersIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id))
                .equals((TransactionIden::Table, TransactionIden::UserId)),
        )
        .and_where(
            Expr::col((TransactionIden::Table, TransactionIden::GroupId)).equals((
                TransactionGroupIden::Table,
                TransactionGroupIden::TransactionGroupId,
            )),
        )
        .and_where(ai_enabled())
        .to_owned();
    let ids = Query::select()
        .expr(Expr::val(QUEUE_KIND_GROUP))
        .column((
            TransactionGroupIden::Table,
            TransactionGroupIden::TransactionGroupId,
        ))
        .from(TransactionGroupIden::Table)
        .and_where(
            Expr::col((
                TransactionGroupIden::Table,
                TransactionGroupIden::DescriptionEmbedding,
            ))
            .is_not_null(),
        )
        .and_where(Expr::exists(owner_has_ai))
        .to_owned();
    queue_rows(EmbeddingRebuildQueueIden::UuidId, ids)
}

#[macros::named_query]
pub fn queue_transaction_embeddings() -> DbQueryWithValues {
    let ids = Query::select()
        .expr(Expr::val(QUEUE_KIND_TRANSACTION))
        .column((
            TransactionDescriptionsIden::Table,
            TransactionDescriptionsIden::TransactionId,
        ))
        .from(TransactionDescriptionsIden::Table)
        .inner_join(
            TransactionIden::Table,
            Expr::col((TransactionIden::Table, TransactionIden::Id)).equals((
                TransactionDescriptionsIden::Table,
                TransactionDescriptionsIden::TransactionId,
            )),
        )
        .inner_join(
            UsersIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id))
                .equals((TransactionIden::Table, TransactionIden::UserId)),
        )
        .and_where(
            Expr::col((
                TransactionDescriptionsIden::Table,
                TransactionDescriptionsIden::Embedding,
            ))
            .is_not_null(),
        )
        .and_where(ai_enabled())
        .to_owned();
    queue_rows(EmbeddingRebuildQueueIden::UuidId, ids)
}

// The column is passed twice: idens are not `Clone`.
fn clear_embeddings(
    table: impl IntoTableRef,
    column: impl IntoIden,
    same_column: impl IntoIden,
) -> DbQueryWithValues {
    Query::update()
        .table(table)
        .value(column, Option::<Vector>::None)
        .and_where(Expr::col(same_column).is_not_null())
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn clear_category_embeddings() -> DbQueryWithValues {
    clear_embeddings(
        TransactionCategoriesIden::Table,
        TransactionCategoriesIden::Embedding,
        TransactionCategoriesIden::Embedding,
    )
}

#[macros::named_query]
pub fn clear_asset_embeddings() -> DbQueryWithValues {
    clear_embeddings(
        AssetsIden::Table,
        AssetsIden::Embedding,
        AssetsIden::Embedding,
    )
}

#[macros::named_query]
pub fn clear_group_embeddings() -> DbQueryWithValues {
    clear_embeddings(
        TransactionGroupIden::Table,
        TransactionGroupIden::DescriptionEmbedding,
        TransactionGroupIden::DescriptionEmbedding,
    )
}

#[macros::named_query]
pub fn clear_transaction_embeddings() -> DbQueryWithValues {
    clear_embeddings(
        TransactionDescriptionsIden::Table,
        TransactionDescriptionsIden::Embedding,
        TransactionDescriptionsIden::Embedding,
    )
}

fn queued_after(kind: &str, id_column: EmbeddingRebuildQueueIden) -> SelectStatement {
    Query::select()
        .from(EmbeddingRebuildQueueIden::Table)
        .and_where(
            Expr::col((
                EmbeddingRebuildQueueIden::Table,
                EmbeddingRebuildQueueIden::Kind,
            ))
            .eq(kind),
        )
        .order_by((EmbeddingRebuildQueueIden::Table, id_column), Order::Asc)
        .to_owned()
}

#[macros::named_query]
pub fn get_queued_categories(after: i32, limit: u64) -> DbQueryWithValues {
    let queued_id = || {
        (
            EmbeddingRebuildQueueIden::Table,
            EmbeddingRebuildQueueIden::IntId,
        )
    };
    queued_after(QUEUE_KIND_CATEGORY, EmbeddingRebuildQueueIden::IntId)
        .expr_as(Expr::col(queued_id()), Alias::new("id"))
        .column((
            TransactionCategoriesIden::Table,
            TransactionCategoriesIden::Category,
        ))
        .column((
            TransactionCategoryTypeIden::Table,
            TransactionCategoryTypeIden::CategoryTypeName,
        ))
        .left_join(
            TransactionCategoriesIden::Table,
            Expr::col((
                TransactionCategoriesIden::Table,
                TransactionCategoriesIden::Id,
            ))
            .equals(queued_id()),
        )
        .left_join(
            TransactionCategoryTypeIden::Table,
            Expr::col((
                TransactionCategoryTypeIden::Table,
                TransactionCategoryTypeIden::Id,
            ))
            .equals((
                TransactionCategoriesIden::Table,
                TransactionCategoriesIden::CategoryType,
            )),
        )
        .and_where(Expr::col(queued_id()).gt(after))
        .limit(limit)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_queued_assets(after: i32, limit: u64) -> DbQueryWithValues {
    let queued_id = || {
        (
            EmbeddingRebuildQueueIden::Table,
            EmbeddingRebuildQueueIden::IntId,
        )
    };
    queued_after(QUEUE_KIND_ASSET, EmbeddingRebuildQueueIden::IntId)
        .expr_as(Expr::col(queued_id()), Alias::new("id"))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .left_join(
            AssetsIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::Id)).equals(queued_id()),
        )
        .and_where(Expr::col(queued_id()).gt(after))
        .limit(limit)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_queued_groups(after: Uuid, limit: u64) -> DbQueryWithValues {
    let queued_id = || {
        (
            EmbeddingRebuildQueueIden::Table,
            EmbeddingRebuildQueueIden::UuidId,
        )
    };
    queued_after(QUEUE_KIND_GROUP, EmbeddingRebuildQueueIden::UuidId)
        .expr_as(Expr::col(queued_id()), Alias::new("id"))
        .column((
            TransactionGroupIden::Table,
            TransactionGroupIden::Description,
        ))
        .left_join(
            TransactionGroupIden::Table,
            Expr::col((
                TransactionGroupIden::Table,
                TransactionGroupIden::TransactionGroupId,
            ))
            .equals(queued_id()),
        )
        .and_where(Expr::col(queued_id()).gt(after))
        .limit(limit)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_queued_transactions(after: Uuid, limit: u64) -> DbQueryWithValues {
    let queued_id = || {
        (
            EmbeddingRebuildQueueIden::Table,
            EmbeddingRebuildQueueIden::UuidId,
        )
    };
    queued_after(QUEUE_KIND_TRANSACTION, EmbeddingRebuildQueueIden::UuidId)
        .expr_as(Expr::col(queued_id()), Alias::new("id"))
        .column((
            TransactionDescriptionsIden::Table,
            TransactionDescriptionsIden::Description,
        ))
        .left_join(
            TransactionDescriptionsIden::Table,
            Expr::col((
                TransactionDescriptionsIden::Table,
                TransactionDescriptionsIden::TransactionId,
            ))
            .equals(queued_id()),
        )
        .and_where(Expr::col(queued_id()).gt(after))
        .limit(limit)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn remove_queued_int(kind: String, id: i32) -> DbQueryWithValues {
    Query::delete()
        .from_table(EmbeddingRebuildQueueIden::Table)
        .and_where(Expr::col(EmbeddingRebuildQueueIden::Kind).eq(kind))
        .and_where(Expr::col(EmbeddingRebuildQueueIden::IntId).eq(id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn remove_queued_uuid(kind: String, id: Uuid) -> DbQueryWithValues {
    Query::delete()
        .from_table(EmbeddingRebuildQueueIden::Table)
        .and_where(Expr::col(EmbeddingRebuildQueueIden::Kind).eq(kind))
        .and_where(Expr::col(EmbeddingRebuildQueueIden::UuidId).eq(id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
