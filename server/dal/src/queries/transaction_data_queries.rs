use sea_query::extension::postgres::PgFunc;
use sea_query::{Expr, ExprTrait, Func, PostgresQueryBuilder, Query};
use sea_query_sqlx::SqlxBinder;
use sqlx::types::Uuid;

use crate::{
    idens::{
        entries_idens::EntryIden,
        transaction_idens::{
            TransactionDescriptionsIden, TransactionDividendsIden, TransactionIden,
        },
    },
    models::transaction_models::{
        AddTransactionDescriptionModel, AddTransactionDividendModel, AddTransactionModel,
        UpdateEntryModel, UpdateTransactionFieldsModel,
    },
};

use super::transaction_queries::{has_entry_in_account, has_entry_outside_account};
use super::DbQueryWithValues;

#[macros::named_query]
pub fn insert_descriptions(models: Vec<AddTransactionDescriptionModel>) -> DbQueryWithValues {
    let mut description_builder = Query::insert()
        .into_table(TransactionDescriptionsIden::Table)
        .columns([
            TransactionDescriptionsIden::TransactionId,
            TransactionDescriptionsIden::Description,
        ])
        .to_owned();

    for model in models.into_iter() {
        description_builder
            .values_panic(vec![model.transaction_id.into(), model.description.into()]);
    }

    description_builder.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn get_transactions_description(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::select()
        .columns([
            TransactionDescriptionsIden::TransactionId,
            TransactionDescriptionsIden::Description,
        ])
        .from(TransactionDescriptionsIden::Table)
        .and_where(
            Expr::col(TransactionDescriptionsIden::TransactionId)
                .eq(PgFunc::any(Expr::val(transaction_ids))),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_dividends(models: Vec<AddTransactionDividendModel>) -> DbQueryWithValues {
    let mut builder = Query::insert()
        .into_table(TransactionDividendsIden::Table)
        .columns([
            TransactionDividendsIden::TransactionId,
            TransactionDividendsIden::SourceAssetId,
        ])
        .to_owned();

    for model in models.into_iter() {
        builder.values_panic(vec![
            model.transaction_id.into(),
            model.source_asset_id.into(),
        ]);
    }

    builder.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn get_transactions_dividends(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::select()
        .columns([
            TransactionDividendsIden::TransactionId,
            TransactionDividendsIden::SourceAssetId,
        ])
        .from(TransactionDividendsIden::Table)
        .and_where(
            Expr::col(TransactionDividendsIden::TransactionId)
                .eq(PgFunc::any(Expr::val(transaction_ids))),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_transactions(models: Vec<AddTransactionModel>) -> DbQueryWithValues {
    let mut builder2 = Query::insert()
        .into_table(TransactionIden::Table)
        .columns([
            TransactionIden::GroupId,
            TransactionIden::UserId,
            TransactionIden::TypeId,
            TransactionIden::DateTransacted,
            TransactionIden::Visibility,
        ])
        .returning_col(TransactionIden::Id)
        .to_owned();
    for model in models.into_iter() {
        builder2.values_panic(vec![
            model.group_id.into(),
            model.user_id.into(),
            model.transaction_type_id.into(),
            model.date.into(),
            model.visibility.into(),
        ]);
    }
    builder2.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn update_entry(entry_id: i32, model: UpdateEntryModel) -> DbQueryWithValues {
    Query::update()
        .table(EntryIden::Table)
        .value(EntryIden::AssetId, model.asset_id)
        .value(EntryIden::AccountId, model.account_id)
        .value(EntryIden::Quantity, model.quantity)
        .value(EntryIden::CategoryId, model.category_id)
        .and_where(Expr::col(EntryIden::Id).eq(entry_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_entries_by_ids(entry_ids: Vec<i32>) -> DbQueryWithValues {
    Query::delete()
        .from_table(EntryIden::Table)
        .and_where(Expr::col(EntryIden::Id).is_in(entry_ids))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_transaction_fields(
    transaction_id: Uuid,
    model: UpdateTransactionFieldsModel,
) -> DbQueryWithValues {
    Query::update()
        .table(TransactionIden::Table)
        .value(TransactionIden::DateTransacted, model.date)
        .value(TransactionIden::TypeId, model.transaction_type_id)
        .and_where(Expr::col(TransactionIden::Id).eq(transaction_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_description(transaction_id: Uuid, description: String) -> DbQueryWithValues {
    Query::update()
        .table(TransactionDescriptionsIden::Table)
        .value(TransactionDescriptionsIden::Description, description)
        .and_where(Expr::col(TransactionDescriptionsIden::TransactionId).eq(transaction_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_descriptions_by_transaction_ids(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::delete()
        .from_table(TransactionDescriptionsIden::Table)
        .and_where(
            Expr::col(TransactionDescriptionsIden::TransactionId)
                .eq(PgFunc::any(Expr::val(transaction_ids))),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_dividend(transaction_id: Uuid, source_asset_id: i32) -> DbQueryWithValues {
    Query::update()
        .table(TransactionDividendsIden::Table)
        .value(TransactionDividendsIden::SourceAssetId, source_asset_id)
        .and_where(Expr::col(TransactionDividendsIden::TransactionId).eq(transaction_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_dividends_by_transaction_ids(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::delete()
        .from_table(TransactionDividendsIden::Table)
        .and_where(
            Expr::col(TransactionDividendsIden::TransactionId)
                .eq(PgFunc::any(Expr::val(transaction_ids))),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn clear_group_id_on_transaction(transaction_id: Uuid) -> DbQueryWithValues {
    Query::update()
        .table(TransactionIden::Table)
        .value(TransactionIden::GroupId, Option::<Uuid>::None)
        .and_where(Expr::col(TransactionIden::Id).eq(transaction_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_transactions_visibility(
    user_id: Uuid,
    transaction_ids: Vec<Uuid>,
    visibility: String,
) -> DbQueryWithValues {
    Query::update()
        .table(TransactionIden::Table)
        .value(TransactionIden::Visibility, visibility)
        .and_where(Expr::col(TransactionIden::Id).is_in(transaction_ids))
        .and_where(Expr::col(TransactionIden::UserId).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_entries_by_transaction_ids(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::delete()
        .from_table(EntryIden::Table)
        .and_where(Expr::col(EntryIden::TransactionId).eq(PgFunc::any(Expr::val(transaction_ids))))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_transactions_by_ids(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::delete()
        .from_table(TransactionIden::Table)
        .and_where(Expr::col(TransactionIden::Id).eq(PgFunc::any(Expr::val(transaction_ids))))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_transactions_only_in_account(user_id: Uuid, account_id: Uuid) -> DbQueryWithValues {
    Query::delete()
        .from_table(TransactionIden::Table)
        .and_where(Expr::col((TransactionIden::Table, TransactionIden::UserId)).eq(user_id))
        .and_where(has_entry_in_account(account_id))
        .and_where(has_entry_outside_account(account_id).not())
        .returning_col(TransactionIden::GroupId)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn count_transactions_only_in_account(user_id: Uuid, account_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .expr(Func::count(Expr::col((
            TransactionIden::Table,
            TransactionIden::Id,
        ))))
        .from(TransactionIden::Table)
        .and_where(Expr::col((TransactionIden::Table, TransactionIden::UserId)).eq(user_id))
        .and_where(has_entry_in_account(account_id))
        .and_where(has_entry_outside_account(account_id).not())
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
