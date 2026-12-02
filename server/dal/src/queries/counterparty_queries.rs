use sea_query::{
    extension::postgres::{PgExpr, PgFunc},
    Alias, Asterisk, CommonTableExpression, Expr, ExprTrait, Func, IntoIden, JoinType, OnConflict,
    Order, PostgresQueryBuilder, Query, WindowStatement, WithClause,
};
use sea_query_sqlx::SqlxBinder;
use sqlx::types::Uuid;

use crate::{
    idens::{
        counterparty_idens::{CounterpartiesIden, TransactionCounterpartiesIden},
        transaction_idens::TransactionIden,
        Unnest,
    },
    models::counterparty_models::AddTransactionCounterpartyModel,
    query_params::paging_params::PaginationMode,
};

use super::{escape_ilike_pattern, DbQueryWithValues};

#[macros::named_query]
pub fn link_counterparties(models: Vec<AddTransactionCounterpartyModel>) -> DbQueryWithValues {
    let input = Alias::new("input");
    let first_spellings = Alias::new("first_spellings");
    let stored = Alias::new("stored");
    let linked = Alias::new("linked");
    let key = Alias::new("key");
    let ord = Alias::new("ord");

    let len = models.len() as i32;
    let (transaction_ids, (user_ids, names)): (Vec<Uuid>, (Vec<Uuid>, Vec<String>)) = models
        .into_iter()
        .map(|model| (model.transaction_id, (model.user_id, model.name)))
        .unzip();
    let input_query = Query::select()
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(transaction_ids)),
            TransactionCounterpartiesIden::TransactionId,
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(user_ids)),
            CounterpartiesIden::UserId,
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(names.clone())),
            CounterpartiesIden::Name,
        )
        .expr_as(
            Func::lower(Func::cust(Unnest).arg(Expr::val(names))),
            key.clone(),
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val((0..len).collect::<Vec<i32>>())),
            ord.clone(),
        )
        .to_owned();

    let first_spellings_query = Query::select()
        .distinct_on([
            (input.clone(), CounterpartiesIden::UserId.into_iden()),
            (input.clone(), key.clone().into_iden()),
        ])
        .columns([
            (input.clone(), CounterpartiesIden::UserId.into_iden()),
            (input.clone(), CounterpartiesIden::Name.into_iden()),
            (input.clone(), key.clone().into_iden()),
        ])
        .from(input.clone())
        .order_by((input.clone(), CounterpartiesIden::UserId), Order::Asc)
        .order_by((input.clone(), key.clone()), Order::Asc)
        .order_by((input.clone(), ord), Order::Asc)
        .to_owned();

    let stored_query = Query::insert()
        .into_table(CounterpartiesIden::Table)
        .columns([CounterpartiesIden::UserId, CounterpartiesIden::Name])
        .select_from(
            Query::select()
                .columns([
                    (first_spellings.clone(), CounterpartiesIden::UserId),
                    (first_spellings.clone(), CounterpartiesIden::Name),
                ])
                .from(first_spellings.clone())
                .order_by(
                    (first_spellings.clone(), CounterpartiesIden::UserId),
                    Order::Asc,
                )
                .order_by((first_spellings.clone(), key.clone()), Order::Asc)
                .to_owned(),
        )
        .expect("the select yields one value per inserted column")
        .on_conflict(
            OnConflict::new()
                .exprs([
                    Expr::col(CounterpartiesIden::UserId),
                    Func::lower(Expr::col(CounterpartiesIden::Name)).into(),
                ])
                .value(
                    CounterpartiesIden::Name,
                    Expr::col((CounterpartiesIden::Table, CounterpartiesIden::Name)),
                )
                .to_owned(),
        )
        .returning(Query::returning().columns([
            CounterpartiesIden::Id,
            CounterpartiesIden::UserId,
            CounterpartiesIden::Name,
        ]))
        .to_owned();

    let linked_query = Query::insert()
        .into_table(TransactionCounterpartiesIden::Table)
        .columns([
            TransactionCounterpartiesIden::TransactionId,
            TransactionCounterpartiesIden::CounterpartyId,
        ])
        .select_from(
            Query::select()
                .column((input.clone(), TransactionCounterpartiesIden::TransactionId))
                .column((stored.clone(), CounterpartiesIden::Id))
                .from(input.clone())
                .inner_join(
                    stored.clone(),
                    Expr::col((stored.clone(), CounterpartiesIden::UserId))
                        .equals((input.clone(), CounterpartiesIden::UserId))
                        .and(
                            Func::lower(Expr::col((stored.clone(), CounterpartiesIden::Name)))
                                .eq(Expr::col((input.clone(), key))),
                        ),
                )
                .inner_join(
                    TransactionIden::Table,
                    Expr::col((TransactionIden::Table, TransactionIden::Id))
                        .equals((input.clone(), TransactionCounterpartiesIden::TransactionId))
                        .and(
                            Expr::col((TransactionIden::Table, TransactionIden::UserId))
                                .equals((input.clone(), CounterpartiesIden::UserId)),
                        ),
                )
                .to_owned(),
        )
        .expect("the select yields one value per inserted column")
        .on_conflict(
            OnConflict::column(TransactionCounterpartiesIden::TransactionId)
                .update_column(TransactionCounterpartiesIden::CounterpartyId)
                .to_owned(),
        )
        .returning(Query::returning().columns([
            TransactionCounterpartiesIden::TransactionId,
            TransactionCounterpartiesIden::CounterpartyId,
        ]))
        .to_owned();

    let cte = |query: sea_query::SubQueryStatement, name: Alias| {
        CommonTableExpression::new()
            .query(query)
            .table_name(name)
            .to_owned()
    };

    Query::select()
        .column((linked.clone(), TransactionCounterpartiesIden::TransactionId))
        .column((stored.clone(), CounterpartiesIden::Name))
        .from(linked.clone())
        .inner_join(
            stored.clone(),
            Expr::col((stored.clone(), CounterpartiesIden::Id)).equals((
                linked.clone(),
                TransactionCounterpartiesIden::CounterpartyId,
            )),
        )
        .to_owned()
        .with(
            WithClause::new()
                .cte(cte(input_query.into(), input))
                .cte(cte(first_spellings_query.into(), first_spellings))
                .cte(cte(stored_query.into(), stored))
                .cte(cte(linked_query.into(), linked))
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn search_counterparties(
    user_id: Uuid,
    search_query: Option<String>,
    pagination: PaginationMode,
) -> DbQueryWithValues {
    let ranked = Alias::new("ranked");
    let cursor_row = Alias::new("cursor_row");
    let last_used = Alias::new("last_used");

    let mut ranked_query = Query::select()
        .columns([
            (CounterpartiesIden::Table, CounterpartiesIden::Id),
            (CounterpartiesIden::Table, CounterpartiesIden::Name),
        ])
        .expr_as(
            Expr::cust_with_exprs(
                "COALESCE(MAX($1), '-infinity'::timestamptz)",
                [Expr::col((
                    TransactionIden::Table,
                    TransactionIden::DateTransacted,
                ))],
            ),
            last_used.clone(),
        )
        .from(CounterpartiesIden::Table)
        .join(
            JoinType::LeftJoin,
            TransactionCounterpartiesIden::Table,
            Expr::col((
                TransactionCounterpartiesIden::Table,
                TransactionCounterpartiesIden::CounterpartyId,
            ))
            .equals((CounterpartiesIden::Table, CounterpartiesIden::Id)),
        )
        .join(
            JoinType::LeftJoin,
            TransactionIden::Table,
            Expr::col((TransactionIden::Table, TransactionIden::Id)).equals((
                TransactionCounterpartiesIden::Table,
                TransactionCounterpartiesIden::TransactionId,
            )),
        )
        .and_where(Expr::col((CounterpartiesIden::Table, CounterpartiesIden::UserId)).eq(user_id))
        .group_by_col((CounterpartiesIden::Table, CounterpartiesIden::Id))
        .to_owned();

    if let Some(query) = search_query {
        ranked_query.and_where(
            Expr::col((CounterpartiesIden::Table, CounterpartiesIden::Name))
                .ilike(escape_ilike_pattern(&query)),
        );
    }

    let mut builder = Query::select()
        .columns([
            (ranked.clone(), Alias::new("id")),
            (ranked.clone(), Alias::new("name")),
        ])
        .from(ranked.clone())
        .order_by((ranked.clone(), last_used.clone()), Order::Desc)
        .order_by_expr(
            Func::lower(Expr::col((ranked.clone(), Alias::new("name")))).into(),
            Order::Asc,
        )
        .to_owned();

    match pagination {
        PaginationMode::Offset(paging) => {
            builder
                .expr_window_as(
                    Expr::col(Asterisk).count(),
                    WindowStatement::default(),
                    Alias::new("total_results"),
                )
                .limit(paging.count)
                .offset(paging.start);
        }
        PaginationMode::Cursor(cursor) => {
            builder
                .join_as(
                    JoinType::InnerJoin,
                    ranked.clone(),
                    cursor_row.clone(),
                    Expr::col((cursor_row.clone(), Alias::new("id"))).eq(cursor.cursor_id),
                )
                .and_where(Expr::cust(
                    "ranked.last_used < cursor_row.last_used \
                     OR (ranked.last_used = cursor_row.last_used \
                     AND LOWER(ranked.name) > LOWER(cursor_row.name))",
                ))
                .limit(cursor.limit + 1);
        }
        PaginationMode::CursorFirstPage { limit } => {
            builder.limit(limit + 1);
        }
    }

    builder
        .with(
            WithClause::new()
                .cte(
                    CommonTableExpression::new()
                        .query(ranked_query)
                        .table_name(ranked)
                        .to_owned(),
                )
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_transaction_counterparties(
    user_id: Uuid,
    transaction_ids: Vec<Uuid>,
) -> DbQueryWithValues {
    Query::select()
        .column((
            TransactionCounterpartiesIden::Table,
            TransactionCounterpartiesIden::TransactionId,
        ))
        .column((CounterpartiesIden::Table, CounterpartiesIden::Name))
        .from(TransactionCounterpartiesIden::Table)
        .inner_join(
            CounterpartiesIden::Table,
            Expr::col((CounterpartiesIden::Table, CounterpartiesIden::Id)).equals((
                TransactionCounterpartiesIden::Table,
                TransactionCounterpartiesIden::CounterpartyId,
            )),
        )
        .and_where(
            Expr::col((
                TransactionCounterpartiesIden::Table,
                TransactionCounterpartiesIden::TransactionId,
            ))
            .eq(PgFunc::any(Expr::val(transaction_ids))),
        )
        .and_where(Expr::col((CounterpartiesIden::Table, CounterpartiesIden::UserId)).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_transaction_counterparties(transaction_ids: Vec<Uuid>) -> DbQueryWithValues {
    Query::delete()
        .from_table(TransactionCounterpartiesIden::Table)
        .and_where(
            Expr::col(TransactionCounterpartiesIden::TransactionId)
                .eq(PgFunc::any(Expr::val(transaction_ids))),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

pub(crate) fn counterparty_name_matches(
    transaction_id: Expr,
    user_id: Expr,
    search_pattern: &str,
) -> Expr {
    Expr::exists(
        Query::select()
            .expr(Expr::val(1))
            .from(TransactionCounterpartiesIden::Table)
            .inner_join(
                CounterpartiesIden::Table,
                Expr::col((CounterpartiesIden::Table, CounterpartiesIden::Id)).equals((
                    TransactionCounterpartiesIden::Table,
                    TransactionCounterpartiesIden::CounterpartyId,
                )),
            )
            .and_where(
                Expr::col((
                    TransactionCounterpartiesIden::Table,
                    TransactionCounterpartiesIden::TransactionId,
                ))
                .eq(transaction_id),
            )
            .and_where(
                Expr::col((CounterpartiesIden::Table, CounterpartiesIden::UserId)).eq(user_id),
            )
            .and_where(
                Expr::col((CounterpartiesIden::Table, CounterpartiesIden::Name))
                    .ilike(search_pattern),
            )
            .to_owned(),
    )
}
