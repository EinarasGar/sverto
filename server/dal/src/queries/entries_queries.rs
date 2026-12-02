use sea_query::{
    extension::postgres::PgFunc, Alias, Expr, ExprTrait, Func, IntoIden, JoinType,
    PostgresQueryBuilder, Query, TableRef,
};
use sea_query_sqlx::SqlxBinder;
use sqlx::types::Uuid;

use crate::{
    idens::{
        account_idens::AccountIden,
        entries_idens::{BinnedEntriesIden, EntryIden},
        transaction_idens::TransactionIden,
        CustomFunc, Unnest,
    },
    models::entry_models::AddEntryModel,
    query_params::get_binned_entries_params::GetBinnedEntriesParams,
};

use super::account_queries::{account_id_not_in, account_type_not_in};
use super::DbQueryWithValues;

#[macros::named_query]
pub fn insert_entries(models: Vec<AddEntryModel>) -> DbQueryWithValues {
    let mut builder2 = Query::insert()
        .into_table(EntryIden::Table)
        .columns([
            EntryIden::AssetId,
            EntryIden::AccountId,
            EntryIden::Quantity,
            EntryIden::CategoryId,
            EntryIden::TransactionId,
        ])
        .returning_col(EntryIden::Id)
        .to_owned();
    for model in models.into_iter() {
        builder2.values_panic(vec![
            model.asset_id.into(),
            model.account_id.into(),
            model.quantity.into(),
            model.category_id.into(),
            model.transaction_id.into(),
        ]);
    }
    builder2.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn get_holdings(
    user_id: Uuid,
    apply_ownership_share: bool,
    include_zero_balances: bool,
) -> DbQueryWithValues {
    let quantity_sum = || {
        if apply_ownership_share {
            Expr::sum(
                Expr::col((EntryIden::Table, EntryIden::Quantity))
                    .mul(Expr::col((AccountIden::Table, AccountIden::OwnershipShare))),
            )
        } else {
            Expr::sum(Expr::col((EntryIden::Table, EntryIden::Quantity)))
        }
    };

    let mut query = Query::select();
    query
        .column((EntryIden::Table, EntryIden::AssetId))
        .column((EntryIden::Table, EntryIden::AccountId))
        .expr_as(quantity_sum(), Alias::new("total_quantity"))
        .from(EntryIden::Table)
        .join(
            JoinType::Join,
            AccountIden::Table,
            Expr::col((EntryIden::Table, EntryIden::AccountId))
                .equals((AccountIden::Table, AccountIden::Id)),
        )
        .and_where(Expr::col((AccountIden::Table, AccountIden::UserId)).eq(user_id))
        .group_by_col((EntryIden::Table, EntryIden::AccountId))
        .group_by_col((EntryIden::Table, EntryIden::AssetId));
    if !include_zero_balances {
        query.and_having(quantity_sum().ne(0));
    }
    query.build_sqlx(PostgresQueryBuilder).into()
}

/// This query takes start time, interval and user id. It then queries the database
/// for entries. It collects the sum of entries untill the starting point and places that in the first
/// bin slot. Then it collects the sum of entries from the starting point and places that in the the rest of the bin slots
///
/// |start_time            |asset_id|sum    |notes                                                 |
/// |----------------------|--------|-------|------------------------------------------------------|
/// |2024-11-13 12:54:00+00|3       |1992   |This is collection of everything before timestamp bin |
/// |2024-11-14 10:54:00+00|3       |-335.00|This is after the timestamp                           |
/// |2024-11-14 10:54:00+00|5       |1286   |                                                      |
/// |2024-11-14 16:54:00+00|3       |-1100  |                                                      |
/// |2024-11-15 10:54:00+00|2       |-12.5  |                                                      |
/// |2024-11-15 10:54:00+00|3       |-50    |                                                      |
///
/// ```sql
/// SELECT "start_time",
///     "asset_id",
///     "sum"
/// FROM (
///         SELECT date_bin(interval '120 seconds', $1, 'epoch') AS "start_time",
///             "entry"."asset_id",
///             SUM("entry"."quantity") AS "sum"
///         FROM "entry"
///             JOIN "transaction" ON "entry"."transaction_id" = "transaction"."id"
///         WHERE "transaction"."user_id" = $2
///             AND "transaction"."date_transacted" < date_bin(interval '120 seconds', $1, 'epoch') + (interval '120 seconds')
///         GROUP BY "entry"."asset_id"
///     ) AS "initial_subquery"
/// UNION ALL
/// (
///     SELECT date_bin(
///             interval '120 seconds',
///             "transaction"."date_transacted",
///             'epoch'
///         ) AS "start_time",
///         "entry"."asset_id",
///         SUM("entry"."quantity") AS "sum"
///     FROM "entry"
///         JOIN "transaction" ON "entry"."transaction_id" = "transaction"."id"
///     WHERE "transaction"."user_id" = $2
///         AND "transaction"."date_transacted" >= date_bin(interval '120 seconds', $1, 'epoch') + (interval '120 seconds')
///     GROUP BY "entry"."asset_id",
///         "start_time"
/// )
/// ORDER BY "start_time" ASC
/// ```
#[macros::named_query]
pub fn get_binned_entries(params: GetBinnedEntriesParams) -> DbQueryWithValues {
    let account_id = params.account_id;

    let sum_expr = if params.apply_ownership_share {
        Expr::sum(
            Expr::col((EntryIden::Table, EntryIden::Quantity))
                .mul(Expr::col((AccountIden::Table, AccountIden::OwnershipShare))),
        )
    } else {
        Expr::sum(Expr::col((EntryIden::Table, EntryIden::Quantity)))
    };

    let scoped_subquery = Query::select()
        .expr_as(
            CustomFunc::date_bin_col(
                params.interval,
                (TransactionIden::Table, TransactionIden::DateTransacted),
            ),
            BinnedEntriesIden::StartTime,
        )
        .column((EntryIden::Table, EntryIden::AssetId))
        .expr_as(sum_expr.clone(), BinnedEntriesIden::Sum)
        .from(EntryIden::Table)
        .join(
            JoinType::Join,
            TransactionIden::Table,
            Expr::col((EntryIden::Table, EntryIden::TransactionId))
                .equals((TransactionIden::Table, TransactionIden::Id)),
        )
        .join(
            JoinType::Join,
            AccountIden::Table,
            Expr::col((EntryIden::Table, EntryIden::AccountId))
                .equals((AccountIden::Table, AccountIden::Id)),
        )
        .and_where(Expr::col((TransactionIden::Table, TransactionIden::UserId)).eq(params.user_id))
        .apply_if(account_id, |q, id| {
            q.and_where(Expr::col((EntryIden::Table, EntryIden::AccountId)).eq(id));
        })
        .apply_if(params.asset_id, |q, id| {
            q.and_where(Expr::col((EntryIden::Table, EntryIden::AssetId)).eq(id));
        })
        .and_where(account_type_not_in(&params.excluded_account_types))
        .and_where(account_id_not_in(&params.excluded_account_ids))
        .apply_if(params.start_date, |q, v| {
            q.and_where(
                Expr::col((TransactionIden::Table, TransactionIden::DateTransacted)).gte(
                    CustomFunc::date_bin_time(params.interval, v)
                        .add(CustomFunc::interval(params.interval)),
                ),
            );
        })
        .group_by_col((EntryIden::Table, EntryIden::AssetId))
        .group_by_col(BinnedEntriesIden::StartTime)
        .to_owned();

    Query::select()
        .column(BinnedEntriesIden::StartTime)
        .column(EntryIden::AssetId)
        .column(BinnedEntriesIden::Sum)
        .from_subquery(scoped_subquery, BinnedEntriesIden::ScopedSubquery)
        .apply_if(params.start_date, |q, v| {
            let intial_subquery = Query::select()
                .expr_as(
                    CustomFunc::date_bin_time(params.interval, v),
                    BinnedEntriesIden::StartTime,
                )
                .column((EntryIden::Table, EntryIden::AssetId))
                .expr_as(sum_expr, BinnedEntriesIden::Sum)
                .from(EntryIden::Table)
                .join(
                    JoinType::Join,
                    TransactionIden::Table,
                    Expr::col((EntryIden::Table, EntryIden::TransactionId))
                        .equals((TransactionIden::Table, TransactionIden::Id)),
                )
                .join(
                    JoinType::Join,
                    AccountIden::Table,
                    Expr::col((EntryIden::Table, EntryIden::AccountId))
                        .equals((AccountIden::Table, AccountIden::Id)),
                )
                .and_where(
                    Expr::col((TransactionIden::Table, TransactionIden::UserId)).eq(params.user_id),
                )
                .apply_if(account_id, |q, id| {
                    q.and_where(Expr::col((EntryIden::Table, EntryIden::AccountId)).eq(id));
                })
                .apply_if(params.asset_id, |q, id| {
                    q.and_where(Expr::col((EntryIden::Table, EntryIden::AssetId)).eq(id));
                })
                .and_where(account_type_not_in(&params.excluded_account_types))
                .and_where(account_id_not_in(&params.excluded_account_ids))
                .and_where(
                    Expr::col((TransactionIden::Table, TransactionIden::DateTransacted))
                        .lt(CustomFunc::date_bin_time(params.interval, v)
                            .add(CustomFunc::interval(params.interval))),
                )
                .group_by_col((EntryIden::Table, EntryIden::AssetId))
                .to_owned();
            q.union(sea_query::UnionType::All, intial_subquery);
        })
        .order_by(BinnedEntriesIden::StartTime, sea_query::Order::Asc)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_oldest_entry_date(
    user_id: Uuid,
    account_id: Option<Uuid>,
    asset_id: Option<i32>,
    excluded_account_types: Vec<i32>,
    excluded_account_ids: Vec<Uuid>,
) -> DbQueryWithValues {
    let mut query = Query::select()
        .expr(Expr::min(Expr::col((
            TransactionIden::Table,
            TransactionIden::DateTransacted,
        ))))
        .from(TransactionIden::Table)
        .and_where(Expr::col((TransactionIden::Table, TransactionIden::UserId)).eq(user_id))
        .to_owned();

    if account_id.is_some()
        || asset_id.is_some()
        || !excluded_account_types.is_empty()
        || !excluded_account_ids.is_empty()
    {
        query
            .join(
                JoinType::Join,
                EntryIden::Table,
                Expr::col((EntryIden::Table, EntryIden::TransactionId))
                    .equals((TransactionIden::Table, TransactionIden::Id)),
            )
            .join(
                JoinType::Join,
                AccountIden::Table,
                Expr::col((EntryIden::Table, EntryIden::AccountId))
                    .equals((AccountIden::Table, AccountIden::Id)),
            )
            .apply_if(account_id, |q, id| {
                q.and_where(Expr::col((EntryIden::Table, EntryIden::AccountId)).eq(id));
            })
            .apply_if(asset_id, |q, id| {
                q.and_where(Expr::col((EntryIden::Table, EntryIden::AssetId)).eq(id));
            })
            .and_where(account_type_not_in(&excluded_account_types))
            .and_where(account_id_not_in(&excluded_account_ids));
    }

    query.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn get_latest_entry_dates(user_id: Uuid, account_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::select()
        .column((EntryIden::Table, EntryIden::AccountId))
        .column((EntryIden::Table, EntryIden::AssetId))
        .expr_as(
            Expr::max(Expr::col((
                TransactionIden::Table,
                TransactionIden::DateTransacted,
            ))),
            TransactionIden::DateTransacted,
        )
        .from(TransactionIden::Table)
        .join(
            JoinType::Join,
            EntryIden::Table,
            Expr::col((EntryIden::Table, EntryIden::TransactionId))
                .equals((TransactionIden::Table, TransactionIden::Id)),
        )
        .and_where(Expr::col((TransactionIden::Table, TransactionIden::UserId)).eq(user_id))
        .and_where(
            Expr::col((EntryIden::Table, EntryIden::AccountId))
                .eq(PgFunc::any(Expr::val(account_ids))),
        )
        .and_where(
            Expr::col((TransactionIden::Table, TransactionIden::DateTransacted))
                .lt(Expr::cust("CURRENT_DATE + 1")),
        )
        .group_by_col((EntryIden::Table, EntryIden::AccountId))
        .group_by_col((EntryIden::Table, EntryIden::AssetId))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_entry_categories(
    user_id: Uuid,
    from_category_id: i32,
    transaction_ids: Vec<Uuid>,
    category_ids: Vec<i32>,
) -> DbQueryWithValues {
    let categorized = Alias::new("categorized");
    let rows = Query::select()
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(transaction_ids)),
            Alias::new("transaction_id"),
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(category_ids)),
            Alias::new("category_id"),
        )
        .to_owned();
    Query::update()
        .table(EntryIden::Table)
        .value(
            EntryIden::CategoryId,
            Expr::col((categorized.clone(), Alias::new("category_id"))),
        )
        .from(TableRef::SubQuery(
            rows.into(),
            categorized.clone().into_iden(),
        ))
        .and_where(
            Expr::col((EntryIden::Table, EntryIden::TransactionId))
                .equals((categorized, Alias::new("transaction_id"))),
        )
        .and_where(Expr::col((EntryIden::Table, EntryIden::CategoryId)).eq(from_category_id))
        .and_where(
            Expr::col((EntryIden::Table, EntryIden::TransactionId)).in_subquery(
                Query::select()
                    .column(TransactionIden::Id)
                    .from(TransactionIden::Table)
                    .and_where(Expr::col(TransactionIden::UserId).eq(user_id))
                    .to_owned(),
            ),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
