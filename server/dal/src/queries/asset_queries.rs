use std::collections::{HashMap, HashSet};

use sea_query::{
    extension::postgres::{PgBinOper, PgExpr, PgFunc},
    Alias, Asterisk, CommonTableExpression, Cond, Expr, ExprTrait, Func, NullOrdering, OnConflict,
    Order, PostgresQueryBuilder, Query, QueryStatementBuilder, SimpleExpr, Value, WindowStatement,
    WithClause,
};
use sea_query_sqlx::SqlxBinder;
use sqlx::types::{time::OffsetDateTime, Uuid};
use time::Duration;

use super::{escape_like, property_queries::is_property_asset};
use crate::{
    idens::{
        account_idens::AccountIden,
        asset_idens::{
            AssetHistoryCalculationIden, AssetHistoryIden, AssetPairSharedMetadataIden,
            AssetPairUserMetadataIden, AssetPairsIden, AssetTypesIden, AssetsAliasIden, AssetsIden,
            OrdinalIden,
        },
        entries_idens::EntryIden,
        ArrayFunc, CustomFunc, Unnest,
    },
    models::asset_models::{
        AssetPair, AssetPairDate, AssetPairRateInsert, InsertAsset, InsertListedAsset,
        ListingVolume,
    },
    query_params::{
        get_asset_refs_params::{GetAssetRefsParams, GetAssetRefsSearchType},
        get_assets_params::{GetAssetsParams, GetAssetsParamsSeachType},
        get_rates_params::{GetRatesParams, GetRatesSeachType},
        search_visible_assets_params::{SearchVisibleAssetsParams, SearchVisibleAssetsType},
    },
};

use super::DbQueryWithValues;

// Among equally good matches the busiest listing comes first: VWRP on the LSE before its
// thinly traded Aquis line.
fn listing_volume() -> Expr {
    Expr::cust(
        "(SELECT m.volume FROM asset_pairs p \
         JOIN asset_pairs_shared_metadata m ON m.pair_id = p.id \
         WHERE p.pair1 = assets.id AND p.pair2 = assets.base_pair_id)",
    )
}

// A currency has no base pair, and comes before a listing that shares its code (US Dollar
// before ProShares Ultra Semiconductors, ticker USD).
fn currency_first() -> Expr {
    Expr::col((AssetsIden::Table, AssetsIden::BasePairId)).is_null()
}

fn with_base_ticker(query: &mut sea_query::SelectStatement) {
    let base_asset = Alias::new("base_asset");
    query
        .expr_as(
            Expr::col((base_asset.clone(), AssetsIden::Ticker)),
            Alias::new("base_ticker"),
        )
        .join_as(
            sea_query::JoinType::LeftJoin,
            AssetsIden::Table,
            base_asset.clone(),
            Expr::col((base_asset, AssetsIden::Id))
                .equals((AssetsIden::Table, AssetsIden::BasePairId)),
        );
}

#[macros::named_query]
pub fn search_visible_assets(params: SearchVisibleAssetsParams) -> DbQueryWithValues {
    let held_assets = Alias::new("held_assets");
    let held = Expr::col((held_assets.clone(), EntryIden::AssetId)).is_not_null();

    let mut query = Query::select();
    query
        .column((AssetsIden::Table, AssetsIden::Id))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .column((AssetsIden::Table, AssetsIden::Exchange))
        .column((AssetsIden::Table, AssetsIden::AssetType))
        .expr_as(held.clone(), Alias::new("held"))
        .from(AssetsIden::Table)
        .join_subquery(
            sea_query::JoinType::LeftJoin,
            Query::select()
                .distinct()
                .column((EntryIden::Table, EntryIden::AssetId))
                .from(EntryIden::Table)
                .inner_join(
                    AccountIden::Table,
                    Expr::col((AccountIden::Table, AccountIden::Id))
                        .equals((EntryIden::Table, EntryIden::AccountId)),
                )
                .and_where(Expr::col((AccountIden::Table, AccountIden::UserId)).eq(params.user_id))
                .group_by_col((EntryIden::Table, EntryIden::AccountId))
                .group_by_col((EntryIden::Table, EntryIden::AssetId))
                .and_having(
                    Expr::col((EntryIden::Table, EntryIden::Quantity))
                        .sum()
                        .ne(0),
                )
                .take(),
            held_assets.clone(),
            Expr::col((held_assets, EntryIden::AssetId))
                .equals((AssetsIden::Table, AssetsIden::Id)),
        )
        .and_where(
            Expr::col((AssetsIden::Table, AssetsIden::UserId))
                .is_null()
                .or(Expr::col((AssetsIden::Table, AssetsIden::UserId)).eq(params.user_id)),
        )
        .and_where(is_property_asset().not());
    with_base_ticker(&mut query);

    if let Some(asset_type) = params.asset_type {
        query.and_where(Expr::col((AssetsIden::Table, AssetsIden::AssetType)).eq(asset_type));
    }

    match params.search_type {
        SearchVisibleAssetsType::ByText(text) => {
            let isin = text.trim().to_uppercase();
            let text = text.to_lowercase();
            let words: Vec<&str> = text
                .split_whitespace()
                .map(|word| word.trim_matches(|c: char| !c.is_alphanumeric()))
                .filter(|word| word.chars().count() >= 2)
                .collect();
            let word_matches: Vec<Expr> =
                words
                    .iter()
                    .map(|word| {
                        let mut word_start = String::from(r"\m");
                        for c in word.chars() {
                            if !c.is_alphanumeric() {
                                word_start.push('\\');
                            }
                            word_start.push(c);
                        }
                        Expr::cust_with_values("assets.asset_name ~* $1", [word_start])
                            .or(Expr::col((AssetsIden::Table, AssetsIden::Ticker))
                                .ilike(format!("{}%", escape_like(word))))
                    })
                    .collect();

            let mut matches = Cond::any()
                .add(Expr::cust_with_values(
                    "LOWER(assets.ticker) = $1",
                    [text.clone()],
                ))
                .add(Expr::col((AssetsIden::Table, AssetsIden::Isin)).eq(isin));
            // A word under three characters gives the trigram indexes nothing to search with and
            // turns the query into a full scan, so short words only count towards the ranking.
            for (word, word_match) in words.iter().zip(&word_matches) {
                if word.chars().count() >= 3 {
                    matches = matches.add(word_match.clone());
                }
            }
            let matched_words = word_matches.into_iter().fold(
                held.clone().cast_as(Alias::new("int")),
                |score, word_match| score.add(word_match.cast_as(Alias::new("int"))),
            );
            let words: Vec<String> = words.into_iter().map(str::to_string).collect();

            query
                .cond_where(matches)
                .order_by_expr(
                    Expr::cust_with_values(
                        "LOWER(assets.ticker) = $1 OR LOWER(assets.asset_name) = $1",
                        [text.clone()],
                    ),
                    Order::Desc,
                )
                // Holding an asset weighs as much as matching one more word: it lifts the Euro
                // for "Euro currency" without lifting it above Euro Stoxx funds for "Euro Stoxx 50".
                .order_by_expr(matched_words, Order::Desc)
                .order_by_expr(held, Order::Desc)
                .order_by_expr(currency_first(), Order::Desc)
                .order_by_expr_with_nulls(listing_volume(), Order::Desc, NullOrdering::Last)
                .order_by_expr(
                    Expr::cust_with_values(
                        "LOWER(assets.ticker) = ANY($1) OR LOWER(assets.asset_name) = ANY($1)",
                        [Value::from(words)],
                    ),
                    Order::Desc,
                )
                .order_by_expr(
                    Expr::col((AssetsIden::Table, AssetsIden::UserId)).is_null(),
                    Order::Asc,
                )
                .order_by_expr(Expr::cust("LENGTH(assets.asset_name)"), Order::Asc);
        }
        SearchVisibleAssetsType::ByEmbedding {
            embedding,
            excluded_ids,
        } => {
            query
                .and_where(Expr::col((AssetsIden::Table, AssetsIden::Embedding)).is_not_null())
                .and_where(
                    Expr::col((AssetsIden::Table, AssetsIden::Id))
                        .ne(PgFunc::all(Expr::val(excluded_ids))),
                )
                .order_by_expr(
                    Expr::col((AssetsIden::Table, AssetsIden::Embedding))
                        .binary(PgBinOper::CosineDistance, Expr::val(embedding)),
                    Order::Asc,
                );
        }
    }

    query
        .limit(params.limit)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_asset_types() -> DbQueryWithValues {
    Query::select()
        .columns(vec![AssetTypesIden::Id, AssetTypesIden::AssetTypeName])
        .from(AssetTypesIden::Table)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_users_assets(user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .column((AssetsIden::Table, AssetsIden::Id))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::AssetType))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .column((AssetsIden::Table, AssetsIden::Exchange))
        .column((AssetsIden::Table, AssetsIden::UserId))
        .expr_as(
            Expr::col((AssetTypesIden::Table, AssetTypesIden::AssetTypeName)),
            Alias::new("asset_type_name"),
        )
        .from(AssetsIden::Table)
        .inner_join(
            AssetTypesIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::AssetType))
                .equals((AssetTypesIden::Table, AssetTypesIden::Id)),
        )
        .and_where(Expr::col((AssetsIden::Table, AssetsIden::UserId)).eq(user_id))
        .and_where(is_property_asset().not())
        .apply(with_base_ticker)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_asset_with_metadata(params: GetAssetsParams) -> DbQueryWithValues {
    let mut get_assets_builder = Query::select()
        .column((AssetsIden::Table, AssetsIden::Id))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::AssetType))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .column((AssetsIden::Table, AssetsIden::Exchange))
        .column((AssetsIden::Table, AssetsIden::UserId))
        .column((AssetTypesIden::Table, AssetTypesIden::AssetTypeName))
        .conditions(
            params.include_metadata,
            |q| {
                let sub_select = Query::select()
                    .column(AssetPairsIden::Pair2)
                    .from(AssetPairsIden::Table)
                    .and_where(
                        Expr::col(AssetPairsIden::Pair1)
                            .eq(Expr::col((AssetsIden::Table, AssetsIden::Id))),
                    )
                    .to_owned();

                q.column((AssetsIden::Table, AssetsIden::BasePairId))
                    .expr_as(
                        Func::cust(ArrayFunc).arg(SimpleExpr::SubQuery(
                            None,
                            Box::new(sub_select.into_sub_query_statement()),
                        )),
                        Alias::new("pairs"),
                    );
            },
            |_q| {},
        )
        .conditions(
            params.paging.is_some(),
            |q| {
                q.expr_window_as(
                    Expr::col(Asterisk).count(),
                    WindowStatement::default(),
                    Alias::new("total_results"),
                );
            },
            |_q| {},
        )
        .from(AssetsIden::Table)
        .inner_join(
            AssetTypesIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::AssetType))
                .equals((AssetTypesIden::Table, AssetTypesIden::Id)),
        )
        .apply(with_base_ticker)
        .to_owned();

    match params.search_type {
        GetAssetsParamsSeachType::ById(pair1) => {
            get_assets_builder.and_where(Expr::col((AssetsIden::Table, AssetsIden::Id)).eq(pair1));
        }
        GetAssetsParamsSeachType::ByIds(ids) => {
            get_assets_builder.and_where(Expr::col((AssetsIden::Table, AssetsIden::Id)).is_in(ids));
        }
        GetAssetsParamsSeachType::ByPairId(pair1, pair2) => {
            get_assets_builder.and_where(
                Expr::col((AssetsIden::Table, AssetsIden::Id))
                    .eq(pair1)
                    .or(Expr::col((AssetsIden::Table, AssetsIden::Id)).eq(pair2)),
            );
        }
        GetAssetsParamsSeachType::All => {
            get_assets_builder.and_where(is_property_asset().not());
        }
        GetAssetsParamsSeachType::ByQuery(ref query) => {
            let query_lower = query.to_lowercase();

            get_assets_builder.and_where(is_property_asset().not());

            get_assets_builder.and_where(
                Expr::cust_with_values("LOWER(assets.ticker) = $1", [query_lower.clone()])
                    .or(Expr::col((AssetsIden::Table, AssetsIden::Ticker))
                        .ilike(format!("{}%", query)))
                    .or(Expr::col((AssetsIden::Table, AssetsIden::AssetName))
                        .ilike(format!("{}%", query)))
                    .or(Expr::col((AssetsIden::Table, AssetsIden::Isin)).eq(query.to_uppercase()))
                    // Words further into the name ("All World" for "Vanguard FTSE All-World").
                    // Under three characters the trigram index has nothing to search with.
                    .or(Expr::cust_with_values(
                        "char_length($1) >= 3 AND $1 <% assets.asset_name",
                        [query.clone()],
                    )),
            );

            get_assets_builder
                .order_by_expr(
                    Expr::cust_with_values(
                        "CASE \
                         WHEN LOWER(assets.ticker) = $1 THEN 0 \
                         WHEN LOWER(assets.asset_name) = $1 THEN 1 \
                         WHEN LOWER(assets.asset_name) LIKE $2 THEN 2 \
                         WHEN LOWER(assets.ticker) LIKE $2 THEN 3 \
                         ELSE 4 END",
                        [query_lower.clone(), format!("{}%", query_lower)],
                    ),
                    Order::Asc,
                )
                .order_by_expr(currency_first(), Order::Desc)
                .order_by_expr_with_nulls(listing_volume(), Order::Desc, NullOrdering::Last)
                .order_by_expr(
                    Expr::cust_with_values(
                        "GREATEST(similarity(assets.asset_name, $1), similarity(assets.ticker, $1))",
                        [query_lower],
                    ),
                    Order::Desc,
                );
        }
    };

    if let Some(asset_type) = params.asset_type {
        get_assets_builder
            .and_where(Expr::col((AssetsIden::Table, AssetsIden::AssetType)).eq(asset_type));
    }

    if let Some(user_id) = params.visible_to {
        get_assets_builder.and_where(
            Expr::col((AssetsIden::Table, AssetsIden::UserId))
                .is_null()
                .or(Expr::col((AssetsIden::Table, AssetsIden::UserId)).eq(user_id)),
        );
    }

    if let Some(paging) = params.paging {
        get_assets_builder.limit(paging.count).offset(paging.start);
    }

    get_assets_builder.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn get_rates(params: GetRatesParams) -> DbQueryWithValues {
    let mut builder = Query::select()
        .column((AssetHistoryIden::Table, AssetHistoryIden::Rate))
        .column((AssetHistoryIden::Table, AssetHistoryIden::RecordedAt))
        .from(AssetHistoryIden::Table)
        .join(
            sea_query::JoinType::Join,
            AssetPairsIden::Table,
            Expr::col((AssetHistoryIden::Table, AssetHistoryIden::PairId))
                .equals((AssetPairsIden::Table, AssetPairsIden::Id)),
        )
        .to_owned();

    match params.search_type {
        GetRatesSeachType::ByPair(pair1, pair2) => {
            builder.and_where(
                Expr::tuple([
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2)),
                ])
                .eq(Expr::tuple([Expr::value(pair1), Expr::value(pair2)])),
            );
        }
        GetRatesSeachType::All => todo!(),
        GetRatesSeachType::ByPairs(_hash_set) => todo!(),
    }

    if let Some(interval) = params.start_end {
        builder
            .and_where(Expr::col(AssetHistoryIden::RecordedAt).lte(interval.end_date))
            .and_where(Expr::col(AssetHistoryIden::RecordedAt).gte(interval.start_date));
    }

    if let Some(limit) = params.limit {
        builder.limit(limit);
    }

    builder
        .order_by(AssetHistoryIden::RecordedAt, Order::Desc)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

/// ```sql
/// SELECT volume
/// FROM asset_pairs_shared_metadata m
///     JOIN asset_pairs p ON m.pair_id = p.id
/// WHERE (p.pair1, p.pair2) IN ((4, 1), (5, 2), (6, 3))
/// ```
#[macros::named_query]
pub fn get_shared_asset_pair_metadata(pairs: Vec<AssetPair>) -> DbQueryWithValues {
    let tuples: Vec<(i32, i32)> = pairs.iter().map(|x| (x.pair1, x.pair2)).collect();
    Query::select()
        .column((
            AssetPairSharedMetadataIden::Table,
            AssetPairSharedMetadataIden::Volume,
        ))
        .from(AssetPairSharedMetadataIden::Table)
        .inner_join(
            AssetPairsIden::Table,
            Expr::col((
                AssetPairSharedMetadataIden::Table,
                AssetPairSharedMetadataIden::Id,
            ))
            .equals((AssetPairsIden::Table, AssetPairsIden::Id)),
        )
        .and_where(
            Expr::tuple([
                Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2)),
            ])
            .in_tuples(tuples),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_asset(id: i32) -> DbQueryWithValues {
    Query::select()
        .column((AssetsIden::Table, AssetsIden::Id))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::AssetType))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .column((AssetsIden::Table, AssetsIden::Exchange))
        .column((AssetsIden::Table, AssetsIden::UserId))
        .column((AssetTypesIden::Table, AssetTypesIden::AssetTypeName))
        .from(AssetsIden::Table)
        .inner_join(
            AssetTypesIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::AssetType))
                .equals((AssetTypesIden::Table, AssetTypesIden::Id)),
        )
        .and_where(Expr::col((AssetsIden::Table, AssetsIden::Id)).eq(id))
        .apply(with_base_ticker)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_pair_id(pair1: i32, pair2: i32) -> DbQueryWithValues {
    Query::select()
        .column((AssetPairsIden::Table, AssetPairsIden::Id))
        .from(AssetPairsIden::Table)
        .and_where(
            Expr::col(AssetPairsIden::Pair1)
                .eq(pair1)
                .and(Expr::col(AssetPairsIden::Pair2).eq(pair2)),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
#[macros::named_query]
pub fn get_pair_market_symbol_info(pair1: i32, pair2: i32) -> DbQueryWithValues {
    let asset2 = Alias::new("asset2");
    Query::select()
        .expr_as(
            Expr::col((AssetPairsIden::Table, AssetPairsIden::Id)),
            Alias::new("pair_id"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Symbol)),
            Alias::new("symbol1"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Ticker)),
            Alias::new("ticker1"),
        )
        .expr_as(
            Expr::col((asset2.clone(), AssetsIden::Ticker)),
            Alias::new("ticker2"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::AssetType)),
            Alias::new("asset_type1"),
        )
        .expr_as(
            Expr::col((asset2.clone(), AssetsIden::AssetType)),
            Alias::new("asset_type2"),
        )
        .from(AssetPairsIden::Table)
        .inner_join(
            AssetsIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
        )
        .join_as(
            sea_query::JoinType::InnerJoin,
            AssetsIden::Table,
            asset2.clone(),
            Expr::col((asset2.clone(), AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair2)),
        )
        .and_where(Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1)).eq(pair1))
        .and_where(Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2)).eq(pair2))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

pub fn copy_in_pair_rates(rates: Vec<AssetPairRateInsert>) -> super::DbCopyCommand {
    use std::fmt::Write;

    let mut csv = String::new();
    for rate in &rates {
        writeln!(csv, "{},{},{}", rate.pair_id, rate.rate, rate.recorded_at).unwrap();
    }

    super::DbCopyCommand {
        statement: "COPY asset_history (pair_id, rate, recorded_at) FROM STDIN WITH (FORMAT csv)"
            .to_string(),
        csv_data: csv.into_bytes(),
    }
}

#[macros::named_query]
pub fn inser_pair(pair: AssetPair) -> DbQueryWithValues {
    Query::insert()
        .into_table(AssetPairsIden::Table)
        .columns([AssetPairsIden::Pair1, AssetPairsIden::Pair2])
        .values_panic([pair.pair1.into(), pair.pair2.into()])
        .returning_col(AssetPairsIden::Id)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_asset(asset: InsertAsset) -> DbQueryWithValues {
    Query::insert()
        .into_table(AssetsIden::Table)
        .columns([
            AssetsIden::AssetType,
            AssetsIden::AssetName,
            AssetsIden::Ticker,
            AssetsIden::BasePairId,
            AssetsIden::UserId,
        ])
        .values_panic([
            asset.asset_type.into(),
            asset.asset_name.into(),
            asset.ticker.into(),
            asset.base_pair_id.into(),
            asset.user_id.into(),
        ])
        .returning_col(AssetsIden::Id)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_listed_assets(
    listings: Vec<InsertListedAsset>,
    currency_type: i32,
) -> DbQueryWithValues {
    let input = Alias::new("input");
    let stored = Alias::new("stored");
    let paired = Alias::new("paired");
    let currency = Alias::new("currency");
    let currency_ticker = Alias::new("currency_ticker");
    let excluded = Alias::new("excluded");

    let mut symbols = Vec::with_capacity(listings.len());
    let mut tickers = Vec::with_capacity(listings.len());
    let mut exchanges: Vec<String> = Vec::with_capacity(listings.len());
    let mut names = Vec::with_capacity(listings.len());
    let mut asset_types = Vec::with_capacity(listings.len());
    let mut isins = Vec::with_capacity(listings.len());
    let mut currencies = Vec::with_capacity(listings.len());
    for listing in listings {
        symbols.push(listing.symbol);
        tickers.push(listing.ticker);
        exchanges.push(listing.exchange.unwrap_or_default());
        names.push(listing.asset_name);
        asset_types.push(listing.asset_type);
        isins.push(listing.isin.unwrap_or_default());
        currencies.push(listing.currency_ticker);
    }

    let input_query = Query::select()
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(symbols)),
            AssetsIden::Symbol,
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(tickers)),
            AssetsIden::Ticker,
        )
        .expr_as(
            Expr::cust_with_values("NULLIF(UNNEST($1), '')", [exchanges]),
            AssetsIden::Exchange,
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(names)),
            AssetsIden::AssetName,
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(asset_types)),
            AssetsIden::AssetType,
        )
        // The array binding takes no NULL elements, so a missing ISIN or exchange travels as ''.
        .expr_as(
            Expr::cust_with_values("NULLIF(UNNEST($1), '')", [isins]),
            AssetsIden::Isin,
        )
        .expr_as(
            Func::cust(Unnest).arg(Expr::val(currencies)),
            currency_ticker.clone(),
        )
        .to_owned();

    // An earlier non-ISIN search stores a listing without its ISIN; a later ISIN search fills it in.
    let stored_query = Query::insert()
        .into_table(AssetsIden::Table)
        .columns([
            AssetsIden::AssetType,
            AssetsIden::AssetName,
            AssetsIden::Ticker,
            AssetsIden::Exchange,
            AssetsIden::Isin,
            AssetsIden::Symbol,
            AssetsIden::BasePairId,
        ])
        .select_from(
            Query::select()
                .column((input.clone(), AssetsIden::AssetType))
                .column((input.clone(), AssetsIden::AssetName))
                .column((input.clone(), AssetsIden::Ticker))
                .column((input.clone(), AssetsIden::Exchange))
                .column((input.clone(), AssetsIden::Isin))
                .column((input.clone(), AssetsIden::Symbol))
                .column((currency.clone(), AssetsIden::Id))
                .from(input.clone())
                .join_as(
                    sea_query::JoinType::InnerJoin,
                    AssetsIden::Table,
                    currency.clone(),
                    Expr::col((currency.clone(), AssetsIden::Ticker))
                        .equals((input.clone(), currency_ticker))
                        .and(Expr::col((currency.clone(), AssetsIden::AssetType)).eq(currency_type))
                        .and(Expr::col((currency.clone(), AssetsIden::UserId)).is_null()),
                )
                .to_owned(),
        )
        .expect("the select yields one value per inserted column")
        .on_conflict(
            OnConflict::column(AssetsIden::Symbol)
                .update_column(AssetsIden::Isin)
                .action_and_where(
                    Expr::col((AssetsIden::Table, AssetsIden::Isin))
                        .is_null()
                        .and(Expr::col((excluded, AssetsIden::Isin)).is_not_null()),
                )
                .to_owned(),
        )
        .returning(Query::returning().columns([
            AssetsIden::Id,
            AssetsIden::AssetName,
            AssetsIden::Ticker,
            AssetsIden::BasePairId,
        ]))
        .to_owned();

    let paired_query = Query::insert()
        .into_table(AssetPairsIden::Table)
        .columns([AssetPairsIden::Pair1, AssetPairsIden::Pair2])
        .select_from(
            Query::select()
                .column((stored.clone(), AssetsIden::Id))
                .column((stored.clone(), AssetsIden::BasePairId))
                .from(stored.clone())
                .to_owned(),
        )
        .expect("the select yields one value per inserted column")
        .on_conflict(
            OnConflict::columns([AssetPairsIden::Pair1, AssetPairsIden::Pair2])
                .do_nothing()
                .to_owned(),
        )
        .to_owned();

    let cte = |query: sea_query::SubQueryStatement, name: Alias| {
        CommonTableExpression::new()
            .query(query)
            .table_name(name)
            .to_owned()
    };

    Query::select()
        .column((stored.clone(), AssetsIden::Id))
        .column((stored.clone(), AssetsIden::AssetName))
        .column((stored.clone(), AssetsIden::Ticker))
        .from(stored.clone())
        .to_owned()
        .with(
            WithClause::new()
                .cte(cte(input_query.into(), input))
                .cte(cte(stored_query.into(), stored))
                .cte(cte(paired_query.into(), paired))
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

// The volume is kept on the pair a listing is priced through: its own base pair.
#[macros::named_query]
pub fn upsert_listing_volumes(volumes: Vec<ListingVolume>) -> DbQueryWithValues {
    let (symbols, volumes): (Vec<String>, Vec<rust_decimal::Decimal>) = volumes
        .into_iter()
        .map(|listing| (listing.symbol, listing.volume))
        .unzip();
    let input = Alias::new("input");
    Query::insert()
        .into_table(AssetPairSharedMetadataIden::Table)
        .columns([
            AssetPairSharedMetadataIden::Id,
            AssetPairSharedMetadataIden::Volume,
        ])
        .select_from(
            Query::select()
                .column((AssetPairsIden::Table, AssetPairsIden::Id))
                .column((input.clone(), AssetPairSharedMetadataIden::Volume))
                .from_subquery(
                    Query::select()
                        .expr_as(
                            Func::cust(Unnest).arg(Expr::val(symbols)),
                            AssetsIden::Symbol,
                        )
                        .expr_as(
                            Func::cust(Unnest).arg(Expr::val(volumes)),
                            AssetPairSharedMetadataIden::Volume,
                        )
                        .take(),
                    input.clone(),
                )
                .inner_join(
                    AssetsIden::Table,
                    Expr::col((AssetsIden::Table, AssetsIden::Symbol))
                        .equals((input, AssetsIden::Symbol)),
                )
                .inner_join(
                    AssetPairsIden::Table,
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1))
                        .equals((AssetsIden::Table, AssetsIden::Id))
                        .and(
                            Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2))
                                .equals((AssetsIden::Table, AssetsIden::BasePairId)),
                        ),
                )
                .to_owned(),
        )
        .expect("the select yields one value per inserted column")
        .on_conflict(
            OnConflict::column(AssetPairSharedMetadataIden::Id)
                .update_column(AssetPairSharedMetadataIden::Volume)
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn asset_exists_by_id_and_user_id(asset_id: i32, user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .expr(Expr::exists(
            Query::select()
                .from(AssetsIden::Table)
                .and_where(Expr::col(AssetsIden::Id).eq(asset_id))
                .and_where(Expr::col(AssetsIden::UserId).eq(user_id))
                .take(),
        ))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn assets_count_by_ids_and_access(asset_ids: Vec<i32>, user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .expr(Expr::col(Asterisk).count())
        .from(AssetsIden::Table)
        .and_where(Expr::col(AssetsIden::Id).is_in(asset_ids))
        .and_where(
            Expr::col(AssetsIden::UserId)
                .eq(user_id)
                .or(Expr::col(AssetsIden::UserId).is_null()),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_assets_raw() -> DbQueryWithValues {
    Query::select()
        .column((AssetsIden::Table, AssetsIden::Id))
        .column((AssetsIden::Table, AssetsIden::AssetType))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .column((AssetsIden::Table, AssetsIden::BasePairId))
        .column((AssetsIden::Table, AssetsIden::UserId))
        .from(AssetsIden::Table)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

/// This query finds either direct asset pair or fall back to base relationship pair
/// And then gets the latest rate for that pair
///
/// ```sql
/// SELECT "filtered"."pair1",
///     "filtered"."pair2",
///     "asset_history"."rate",
///     "asset_history"."recorded_at"
/// FROM (
///         SELECT COALESCE("pairs"."pair1", "base_pairs"."pair1") AS "pair1",
///             COALESCE("pairs"."pair2", "base_pairs"."pair2") AS "pair2",
///             COALESCE("pairs"."id", "base_pairs"."id") AS "id"
///         FROM (
///                 SELECT "asset_pairs"."id",
///                     "asset_pairs"."pair1",
///                     "asset_pairs"."pair2"
///                 FROM "asset_pairs"
///                     JOIN "assets" ON "assets"."id" = "asset_pairs"."pair1"
///                 WHERE "asset_pairs"."pair1" IN (5)
///                     AND "asset_pairs"."pair2" = "assets"."base_pair_id"
///             ) AS "base_pairs"
///             FULL OUTER JOIN (
///                 SELECT "asset_pairs"."id",
///                     "asset_pairs"."pair1",
///                     "asset_pairs"."pair2"
///                 FROM "asset_pairs"
///                 WHERE ("asset_pairs"."pair1", "asset_pairs"."pair2") IN ((5, 3))
///             ) AS "pairs" ON "pairs"."pair1" = "base_pairs"."pair1"
///     ) AS "filtered"
///     JOIN LATERAL (
///         SELECT "rate",
///             "recorded_at"
///         FROM "asset_history"
///         WHERE "pair_id" = "filtered"."id"
///         ORDER BY "recorded_at" DESC
///         LIMIT 1
///     ) AS "asset_history" ON TRUE
/// ```
#[macros::named_query]
pub fn get_latest_asset_pair_rates(
    pairs: Vec<AssetPair>,
    date_floor: Option<OffsetDateTime>,
) -> DbQueryWithValues {
    let tuples: Vec<(i32, i32)> = pairs.iter().map(|x| (x.pair1, x.pair2)).collect();
    let base_main_ids: Vec<i32> = pairs.iter().map(|x| x.pair1).collect();

    let base_pairs_query = Query::select()
        .column((AssetPairsIden::Table, AssetPairsIden::Id))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
        .from(AssetPairsIden::Table)
        .join(
            sea_query::JoinType::Join,
            AssetsIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
        )
        .and_where(Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1)).is_in(base_main_ids))
        .and_where(
            Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2))
                .equals((AssetsIden::Table, AssetsIden::BasePairId)),
        )
        .to_owned();

    let pairs_query = Query::select()
        .column((AssetPairsIden::Table, AssetPairsIden::Id))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
        .from(AssetPairsIden::Table)
        .and_where(
            Expr::tuple([
                Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2)),
            ])
            .in_tuples(tuples),
        )
        .to_owned();

    let filtered_query = Query::select()
        .expr_as(
            Func::coalesce([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair1)),
                Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1)),
            ]),
            AssetPairsIden::Pair1,
        )
        .expr_as(
            Func::coalesce([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair2)),
                Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair2)),
            ]),
            AssetPairsIden::Pair2,
        )
        .expr_as(
            Func::coalesce([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Id)),
                Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Id)),
            ]),
            AssetPairsIden::Id,
        )
        .from_subquery(base_pairs_query, AssetsAliasIden::BasePairsSubquery)
        .join_subquery(
            sea_query::JoinType::FullOuterJoin,
            pairs_query,
            AssetsAliasIden::PairsSubquery,
            Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair1))
                .equals((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1)),
        )
        .to_owned();

    Query::select()
        .column((
            AssetsAliasIden::FilteredPairsSubquery,
            AssetPairsIden::Pair1,
        ))
        .column((
            AssetsAliasIden::FilteredPairsSubquery,
            AssetPairsIden::Pair2,
        ))
        .column((AssetHistoryIden::Table, AssetHistoryIden::Rate))
        .column((AssetHistoryIden::Table, AssetHistoryIden::RecordedAt))
        .from_subquery(filtered_query, AssetsAliasIden::FilteredPairsSubquery)
        .join_lateral(
            sea_query::JoinType::Join,
            Query::select()
                .columns([AssetHistoryIden::Rate, AssetHistoryIden::RecordedAt])
                .from(AssetHistoryIden::Table)
                .and_where(
                    Expr::col(AssetHistoryIden::PairId)
                        .equals((AssetsAliasIden::FilteredPairsSubquery, AssetPairsIden::Id)),
                )
                .conditions(
                    date_floor.is_none(),
                    // if condition is true then add the following condition
                    |q| {
                        q.limit(1)
                            .order_by(AssetHistoryIden::RecordedAt, sea_query::Order::Desc);
                    },
                    // otherwise leave it as is
                    |_q| {},
                )
                .conditions(
                    date_floor.is_some(), // if condition is true then add the following condition
                    |q| {
                        q.and_where(
                            Expr::col(AssetHistoryIden::RecordedAt)
                                .gte(Expr::val(date_floor.unwrap())),
                        )
                        .order_by(AssetHistoryIden::RecordedAt, sea_query::Order::Asc);
                    },
                    // otherwise leave it as is
                    |_q| {},
                )
                .take(),
            AssetHistoryIden::Table,
            Expr::value(true),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

/// This query takes in array of `AssetPairDate`, which contains asset id 1, asset id 2 and date
/// For each pair it tries to get pair id from the database. If not found, it tries to get pair id
/// with the base id for the first asset.
/// For each passed element in array retruns a row with the latest price for that pair (or that base pair)
/// If price is not found, it returns null for the price and date.
/// If pair is not found, it returns null for all elements in the row.
/// Results are ordered by the input order using an ordinal column.
///
/// Executes the following query
/// Returns response which can be mapped to `AssetPairRate`
/// ```sql
/// SELECT "pair_ids_dates_list"."pair1",
///     "pair_ids_dates_list"."pair2",
///     "asset_history"."rate",
///     "asset_history"."date"
/// FROM (
///         SELECT COALESCE("pairs"."pair1", "base_pairs"."pair1") AS "pair1",
///             COALESCE("pairs"."pair2", "base_pairs"."pair2") AS "pair2",
///             COALESCE("pairs"."id", "base_pairs"."id") AS "id",
///             "pairs_dates_list"."date",
///             "pairs_dates_list"."ord"
///         FROM (
///                 SELECT unnest(ARRAY [5, ...]) AS "pair1",
///                     unnest(ARRAY [2, ...]) AS "pair2",
///                     unnest(ARRAY ['2003-01-01 12:00:00'::timestamp, ...]
///                     ) AS "date",
///                     unnest(ARRAY [1, 2, ...]) AS "ord"
///             ) AS "pairs_dates_list"
///             LEFT JOIN (
///                 SELECT "asset_pairs"."id",
///                     "asset_pairs"."pair1",
///                     "asset_pairs"."pair2"
///                 FROM "asset_pairs"
///             ) AS "pairs" ON ("pairs"."pair1", "pairs"."pair2") = (
///                 "pairs_dates_list"."pair1",
///                 "pairs_dates_list"."pair2"
///             )
///             LEFT JOIN (
///                 SELECT "asset_pairs"."id",
///                     "asset_pairs"."pair1",
///                     "asset_pairs"."pair2"
///                 FROM "asset_pairs"
///                     JOIN "assets" ON "assets"."id" = "asset_pairs"."pair1"
///                 WHERE "asset_pairs"."pair2" = "assets"."base_pair_id"
///             ) AS "base_pairs" ON "base_pairs"."pair1" = "pairs_dates_list"."pair1"
///     ) AS "pair_ids_dates_list"
///     LEFT JOIN LATERAL (
///         SELECT "rate",
///             "date"
///         FROM "asset_history"
///         WHERE "pair_id" = "pair_ids_dates_list"."id"
///             AND "date" <= "pair_ids_dates_list"."date"
///         ORDER BY "date" DESC
///         LIMIT 1
///     ) AS "asset_history" ON TRUE
/// ORDER BY "pair_ids_dates_list"."ord"
/// ```
#[macros::named_query]
pub fn get_pair_prices_by_dates(pair_dates: Vec<AssetPairDate>) -> DbQueryWithValues {
    let len = pair_dates.len() as i32;
    let assets_1_array = Value::Array(
        sea_query::ArrayType::Int,
        Some(Box::new(
            pair_dates.iter().map(|x| x.pair1.into()).collect(),
        )),
    );
    let assets_2_array = Value::Array(
        sea_query::ArrayType::Int,
        Some(Box::new(
            pair_dates.iter().map(|x| x.pair2.into()).collect(),
        )),
    );
    let target_date_array = Value::Array(
        sea_query::ArrayType::TimeDateTimeWithTimeZone,
        Some(Box::new(pair_dates.iter().map(|x| x.date.into()).collect())),
    );
    let ord_array = Value::Array(
        sea_query::ArrayType::Int,
        Some(Box::new((1..=len).map(|i| i.into()).collect())),
    );

    let asset_pairs_dates = Query::select()
        .expr_as(
            Func::cust(Unnest).arg(assets_1_array),
            AssetPairsIden::Pair1,
        )
        .expr_as(
            Func::cust(Unnest).arg(assets_2_array),
            AssetPairsIden::Pair2,
        )
        .expr_as(
            Func::cust(Unnest).arg(target_date_array),
            AssetHistoryIden::RecordedAt,
        )
        .expr_as(Func::cust(Unnest).arg(ord_array), OrdinalIden::Ord)
        .to_owned();

    let base_pairs_query = Query::select()
        .column((AssetPairsIden::Table, AssetPairsIden::Id))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
        .from(AssetPairsIden::Table)
        .join(
            sea_query::JoinType::Join,
            AssetsIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
        )
        .and_where(
            Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2))
                .equals((AssetsIden::Table, AssetsIden::BasePairId)),
        )
        .to_owned();

    let pairs_query = Query::select()
        .column((AssetPairsIden::Table, AssetPairsIden::Id))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
        .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
        .from(AssetPairsIden::Table)
        .to_owned();

    // A currency with no stored pair to the reference (EUR to BOB) has no base pair to fall back
    // on either; it still answers for the pair asked about, with no rate.
    let paior_ids_dates_query = Query::select()
        .expr_as(
            Func::coalesce([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair1)),
                Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1)),
                Expr::col((AssetsAliasIden::PairsDatesList, AssetPairsIden::Pair1)),
            ]),
            AssetPairsIden::Pair1,
        )
        .expr_as(
            Func::coalesce([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair2)),
                Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair2)),
                Expr::col((AssetsAliasIden::PairsDatesList, AssetPairsIden::Pair2)),
            ]),
            AssetPairsIden::Pair2,
        )
        .expr_as(
            Func::coalesce([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Id)),
                Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Id)),
            ]),
            AssetPairsIden::Id,
        )
        .column((
            AssetsAliasIden::PairsDatesList,
            AssetHistoryIden::RecordedAt,
        ))
        .column((AssetsAliasIden::PairsDatesList, OrdinalIden::Ord))
        .from_subquery(asset_pairs_dates, AssetsAliasIden::PairsDatesList)
        .join_subquery(
            sea_query::JoinType::LeftJoin,
            pairs_query,
            AssetsAliasIden::PairsSubquery,
            Expr::tuple([
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair1)),
                Expr::col((AssetsAliasIden::PairsSubquery, AssetPairsIden::Pair2)),
            ])
            .eq(Expr::tuple([
                Expr::col((AssetsAliasIden::PairsDatesList, AssetPairsIden::Pair1)),
                Expr::col((AssetsAliasIden::PairsDatesList, AssetPairsIden::Pair2)),
            ])),
        )
        .join_subquery(
            sea_query::JoinType::LeftJoin,
            base_pairs_query,
            AssetsAliasIden::BasePairsSubquery,
            Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1))
                .equals((AssetsAliasIden::PairsDatesList, AssetPairsIden::Pair1)),
        )
        .to_owned();

    let history_query = Query::select()
        .columns([AssetHistoryIden::Rate, AssetHistoryIden::RecordedAt])
        .from(AssetHistoryIden::Table)
        .and_where(
            Expr::col(AssetHistoryIden::PairId)
                .equals((AssetsAliasIden::PairIdsDatesList, AssetPairsIden::Id)),
        )
        .and_where(Expr::col(AssetHistoryIden::RecordedAt).lte(Expr::col((
            AssetsAliasIden::PairIdsDatesList,
            AssetHistoryIden::RecordedAt,
        ))))
        .order_by(AssetHistoryIden::RecordedAt, Order::Desc)
        .limit(1)
        .to_owned();

    Query::select()
        .column((AssetsAliasIden::PairIdsDatesList, AssetPairsIden::Pair1))
        .column((AssetsAliasIden::PairIdsDatesList, AssetPairsIden::Pair2))
        .column((AssetHistoryIden::Table, AssetHistoryIden::Rate))
        .column((AssetHistoryIden::Table, AssetHistoryIden::RecordedAt))
        .from_subquery(paior_ids_dates_query, AssetsAliasIden::PairIdsDatesList)
        .join_lateral(
            sea_query::JoinType::LeftJoin,
            history_query,
            AssetHistoryIden::Table,
            Expr::cust("TRUE"),
        )
        .order_by(
            (AssetsAliasIden::PairIdsDatesList, OrdinalIden::Ord),
            Order::Asc,
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

/// This query takes a list of asset ids and dates and a reference asset and interval
/// It then queries the database to get asset rates from the date for that asset in intervals.
/// If it doesn't find direct pair, it also queries base rate conversion
///
/// Executes the following query
/// Returns response which can be mapped to `AssetPairRate`
/// ```sql
/// WITH "input" AS (
///     SELECT unnest($1) AS "pair1",
///         unnest($2) AS "date"
/// ),
/// "base_pairs" AS (
///     SELECT "asset_pairs"."id",
///         "asset_pairs"."pair1",
///         "asset_pairs"."pair2"
///     FROM "asset_pairs"
///         JOIN "assets" ON "assets"."id" = "asset_pairs"."pair1"
///         JOIN "input" ON "input"."pair1" = "asset_pairs"."pair1"
///     WHERE "asset_pairs"."pair2" = "assets"."base_pair_id"
/// ),
/// "direct_pairs" AS (
///     SELECT "asset_pairs"."id",
///         "asset_pairs"."pair1",
///         "asset_pairs"."pair2"
///     FROM "asset_pairs"
///         JOIN "input" ON "input"."pair1" = "asset_pairs"."pair1"
///     WHERE "asset_pairs"."pair2" = $3
/// ),
/// "combined_pairs" AS (
///     SELECT "input"."date" AS "date",
///         COALESCE("direct_pairs"."pair1", "base_pairs"."pair1") AS "pair1",
///         COALESCE("direct_pairs"."pair2", "base_pairs"."pair2") AS "pair2",
///         COALESCE("direct_pairs"."id", "base_pairs"."id") AS "id"
///     FROM "base_pairs"
///         FULL OUTER JOIN "direct_pairs" ON "direct_pairs"."pair1" = "base_pairs"."pair1"
///         JOIN "input" ON "input"."pair1" = "base_pairs"."pair1"
/// ),
/// "secondary_pairs" AS (
///     SELECT MIN("combined_pairs"."date") AS "date",
///         "asset_pairs"."id",
///         "asset_pairs"."pair1",
///         "asset_pairs"."pair2"
///     FROM "asset_pairs"
///         JOIN "combined_pairs" ON "combined_pairs"."pair2" = "asset_pairs"."pair1"
///     WHERE "asset_pairs"."pair2" = $4
///     GROUP BY "asset_pairs"."id",
///         "asset_pairs"."pair1",
///         "asset_pairs"."pair2"
/// ),
/// "all_filtered_pairs" AS (
///     SELECT "combined_pairs"."date",
///         "combined_pairs"."pair1",
///         "combined_pairs"."pair2",
///         "combined_pairs"."id"
///     FROM "combined_pairs"
///     UNION ALL
///     (
///         SELECT "secondary_pairs"."date",
///             "secondary_pairs"."pair1",
///             "secondary_pairs"."pair2",
///             "secondary_pairs"."id"
///         FROM "secondary_pairs"
///     )
/// )
/// SELECT "all_filtered_pairs"."pair1",
///     "all_filtered_pairs"."pair2",
///     AVG("asset_history"."rate") AS "avg_rate",
///     date_bin(
///         interval '172800 seconds',
///         "asset_history"."recorded_at",
///         'epoch'
///     ) AS "binned_date"
/// FROM "all_filtered_pairs"
///     JOIN LATERAL (
///         SELECT "rate",
///             "recorded_at"
///         FROM (
///                 SELECT "rate",
///                     "recorded_at"
///                 FROM "asset_history"
///                 WHERE "pair_id" = "all_filtered_pairs"."id"
///                     AND "recorded_at" > "all_filtered_pairs"."date"
///                 UNION ALL
///                 (
///                     SELECT "rate",
///                         "recorded_at"
///                     FROM "asset_history"
///                     WHERE "pair_id" = "all_filtered_pairs"."id"
///                         AND "recorded_at" <= "all_filtered_pairs"."date"
///                     ORDER BY "recorded_at" DESC
///                     LIMIT $5
///                 )
///             ) AS "asset_history"
///         ORDER BY "recorded_at" ASC
///     ) AS "asset_history" ON TRUE
/// GROUP BY "all_filtered_pairs"."pair1",
///     "all_filtered_pairs"."pair2",
///     "binned_date"
/// ORDER BY "binned_date" ASC
/// ```
#[macros::named_query]
pub fn get_asset_pairs_rates_with_conversions(
    reference_asset: i32,
    asset_dates: HashMap<i32, OffsetDateTime>,
    interval: Duration,
) -> DbQueryWithValues {
    let mut ids_vec = Vec::new();
    let mut dates_vec = Vec::new();
    asset_dates.into_iter().for_each(|(k, v)| {
        ids_vec.push(k.into());
        dates_vec.push(v.into());
    });

    let ids_array = Value::Array(sea_query::ArrayType::Int, Some(Box::new(ids_vec)));

    let timestamp_array = Value::Array(
        sea_query::ArrayType::TimeDateTimeWithTimeZone,
        Some(Box::new(dates_vec)),
    );

    let input_cte = CommonTableExpression::new()
        .query(
            Query::select()
                .expr_as(Func::cust(Unnest).arg(ids_array), AssetPairsIden::Pair1)
                .expr_as(
                    Func::cust(Unnest).arg(timestamp_array),
                    AssetHistoryCalculationIden::Date,
                )
                .to_owned(),
        )
        .table_name(AssetsAliasIden::InputSubquery)
        .to_owned();

    let base_asset_pairs_cte = CommonTableExpression::new()
        .query(
            Query::select()
                .column((AssetPairsIden::Table, AssetPairsIden::Id))
                .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
                .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
                .from(AssetPairsIden::Table)
                .join(
                    sea_query::JoinType::Join,
                    AssetsIden::Table,
                    Expr::col((AssetsIden::Table, AssetsIden::Id))
                        .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                )
                .join(
                    sea_query::JoinType::Join,
                    AssetsAliasIden::InputSubquery,
                    Expr::col((AssetsAliasIden::InputSubquery, AssetPairsIden::Pair1))
                        .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                )
                .and_where(
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2))
                        .equals((AssetsIden::Table, AssetsIden::BasePairId)),
                )
                .to_owned(),
        )
        .table_name(AssetsAliasIden::BasePairsSubquery)
        .to_owned();

    let direct_pairs_cte = CommonTableExpression::new()
        .query(
            Query::select()
                .column((AssetPairsIden::Table, AssetPairsIden::Id))
                .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
                .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
                .from(AssetPairsIden::Table)
                .join(
                    sea_query::JoinType::Join,
                    AssetsAliasIden::InputSubquery,
                    Expr::col((AssetsAliasIden::InputSubquery, AssetPairsIden::Pair1))
                        .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                )
                .and_where(
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2)).eq(reference_asset),
                )
                .to_owned(),
        )
        .table_name(AssetsAliasIden::DirectPairsSubquery)
        .to_owned();

    let combined_pairs_cte = CommonTableExpression::new()
        .query(
            Query::select()
                .expr_as(
                    Expr::col((
                        AssetsAliasIden::InputSubquery,
                        AssetHistoryCalculationIden::Date,
                    )),
                    AssetHistoryCalculationIden::Date,
                )
                .expr_as(
                    Func::coalesce([
                        Expr::col((AssetsAliasIden::DirectPairsSubquery, AssetPairsIden::Pair1)),
                        Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1)),
                    ]),
                    AssetPairsIden::Pair1,
                )
                .expr_as(
                    Func::coalesce([
                        Expr::col((AssetsAliasIden::DirectPairsSubquery, AssetPairsIden::Pair2)),
                        Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair2)),
                    ]),
                    AssetPairsIden::Pair2,
                )
                .expr_as(
                    Func::coalesce([
                        Expr::col((AssetsAliasIden::DirectPairsSubquery, AssetPairsIden::Id)),
                        Expr::col((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Id)),
                    ]),
                    AssetPairsIden::Id,
                )
                .from(AssetsAliasIden::BasePairsSubquery)
                .join(
                    sea_query::JoinType::FullOuterJoin,
                    AssetsAliasIden::DirectPairsSubquery,
                    Expr::col((AssetsAliasIden::DirectPairsSubquery, AssetPairsIden::Pair1))
                        .equals((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1)),
                )
                .join(
                    sea_query::JoinType::Join,
                    AssetsAliasIden::InputSubquery,
                    Expr::col((AssetsAliasIden::InputSubquery, AssetPairsIden::Pair1))
                        .equals((AssetsAliasIden::BasePairsSubquery, AssetPairsIden::Pair1))
                        .or(
                            Expr::col((AssetsAliasIden::InputSubquery, AssetPairsIden::Pair1))
                                .equals((
                                    AssetsAliasIden::DirectPairsSubquery,
                                    AssetPairsIden::Pair1,
                                )),
                        ),
                )
                .to_owned(),
        )
        .table_name(AssetsAliasIden::CombinedPairsSubquery)
        .to_owned();

    let secondary_pairs_cte = CommonTableExpression::new()
        .query(
            Query::select()
                .expr_as(
                    Func::min(Expr::col((
                        AssetsAliasIden::CombinedPairsSubquery,
                        AssetHistoryCalculationIden::Date,
                    ))),
                    AssetHistoryCalculationIden::Date,
                )
                .column((AssetPairsIden::Table, AssetPairsIden::Id))
                .column((AssetPairsIden::Table, AssetPairsIden::Pair1))
                .column((AssetPairsIden::Table, AssetPairsIden::Pair2))
                .from(AssetPairsIden::Table)
                .join(
                    sea_query::JoinType::Join,
                    AssetsAliasIden::CombinedPairsSubquery,
                    Expr::col((
                        AssetsAliasIden::CombinedPairsSubquery,
                        AssetPairsIden::Pair2,
                    ))
                    .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
                )
                .and_where(
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2)).eq(reference_asset),
                )
                .group_by_columns([
                    (AssetPairsIden::Table, AssetPairsIden::Id),
                    (AssetPairsIden::Table, AssetPairsIden::Pair1),
                    (AssetPairsIden::Table, AssetPairsIden::Pair2),
                ])
                .to_owned(),
        )
        .table_name(AssetsAliasIden::SecondaryPairsSubquery)
        .to_owned();

    let all_filtered_pairs_cte = CommonTableExpression::new()
        .query(
            Query::select()
                .column((
                    AssetsAliasIden::CombinedPairsSubquery,
                    AssetHistoryCalculationIden::Date,
                ))
                .column((
                    AssetsAliasIden::CombinedPairsSubquery,
                    AssetPairsIden::Pair1,
                ))
                .column((
                    AssetsAliasIden::CombinedPairsSubquery,
                    AssetPairsIden::Pair2,
                ))
                .column((AssetsAliasIden::CombinedPairsSubquery, AssetPairsIden::Id))
                .from(AssetsAliasIden::CombinedPairsSubquery)
                .union(
                    sea_query::UnionType::All,
                    Query::select()
                        .column((
                            AssetsAliasIden::SecondaryPairsSubquery,
                            AssetHistoryCalculationIden::Date,
                        ))
                        .column((
                            AssetsAliasIden::SecondaryPairsSubquery,
                            AssetPairsIden::Pair1,
                        ))
                        .column((
                            AssetsAliasIden::SecondaryPairsSubquery,
                            AssetPairsIden::Pair2,
                        ))
                        .column((AssetsAliasIden::SecondaryPairsSubquery, AssetPairsIden::Id))
                        .from(AssetsAliasIden::SecondaryPairsSubquery)
                        .to_owned(),
                )
                .to_owned(),
        )
        .table_name(AssetsAliasIden::AllFilteredPairsSubquery)
        .to_owned();

    let lateral_history_subquery = Query::select()
        .columns([AssetHistoryIden::Rate, AssetHistoryIden::RecordedAt])
        .from_subquery(
            Query::select()
                .columns([AssetHistoryIden::Rate, AssetHistoryIden::RecordedAt])
                .from(AssetHistoryIden::Table)
                .and_where(
                    Expr::col(AssetHistoryIden::PairId)
                        .equals((
                            AssetsAliasIden::AllFilteredPairsSubquery,
                            AssetPairsIden::Id,
                        ))
                        .and(Expr::col(AssetHistoryIden::RecordedAt).gt(Expr::col((
                            AssetsAliasIden::AllFilteredPairsSubquery,
                            AssetHistoryCalculationIden::Date,
                        )))),
                )
                .union(
                    sea_query::UnionType::All,
                    Query::select()
                        .columns([AssetHistoryIden::Rate, AssetHistoryIden::RecordedAt])
                        .from(AssetHistoryIden::Table)
                        .and_where(
                            Expr::col(AssetHistoryIden::PairId)
                                .equals((
                                    AssetsAliasIden::AllFilteredPairsSubquery,
                                    AssetPairsIden::Id,
                                ))
                                .and(Expr::col(AssetHistoryIden::RecordedAt).lte(Expr::col((
                                    AssetsAliasIden::AllFilteredPairsSubquery,
                                    AssetHistoryCalculationIden::Date,
                                )))),
                        )
                        .order_by(AssetHistoryIden::RecordedAt, Order::Desc)
                        .limit(1)
                        .to_owned(),
                )
                .to_owned(),
            AssetHistoryIden::Table,
        )
        .order_by(AssetHistoryIden::RecordedAt, Order::Asc)
        .to_owned();

    let main_query = Query::select()
        .column((
            AssetsAliasIden::AllFilteredPairsSubquery,
            AssetPairsIden::Pair1,
        ))
        .column((
            AssetsAliasIden::AllFilteredPairsSubquery,
            AssetPairsIden::Pair2,
        ))
        .expr_as(
            Func::avg(Expr::col((AssetHistoryIden::Table, AssetHistoryIden::Rate))),
            AssetHistoryCalculationIden::AvgRate,
        )
        .expr_as(
            CustomFunc::date_bin_col(
                interval,
                (AssetHistoryIden::Table, AssetHistoryIden::RecordedAt),
            ),
            AssetHistoryCalculationIden::BinnedDate,
        )
        .from(AssetsAliasIden::AllFilteredPairsSubquery)
        .join_lateral(
            sea_query::JoinType::Join,
            lateral_history_subquery,
            AssetHistoryIden::Table,
            Expr::cust("TRUE"),
        )
        .group_by_columns([
            (
                AssetsAliasIden::AllFilteredPairsSubquery,
                AssetPairsIden::Pair1,
            ),
            (
                AssetsAliasIden::AllFilteredPairsSubquery,
                AssetPairsIden::Pair2,
            ),
        ])
        .group_by_col(AssetHistoryCalculationIden::BinnedDate)
        .order_by(AssetHistoryCalculationIden::BinnedDate, Order::Asc)
        .to_owned();

    main_query
        .with(
            WithClause::new()
                .cte(input_cte)
                .cte(base_asset_pairs_cte)
                .cte(direct_pairs_cte)
                .cte(combined_pairs_cte)
                .cte(secondary_pairs_cte)
                .cte(all_filtered_pairs_cte)
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_assets_base_pair_ids(ids: HashSet<i32>) -> DbQueryWithValues {
    Query::select()
        .column(AssetsIden::Id)
        .column(AssetsIden::BasePairId)
        .from(AssetsIden::Table)
        .and_where(Expr::col(AssetsIden::Id).is_in(ids))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_asset(
    asset_id: i32,
    name: String,
    ticker: String,
    asset_type: i32,
    base_pair_id: i32,
    user_id: Uuid,
) -> DbQueryWithValues {
    Query::update()
        .table(AssetsIden::Table)
        .value(AssetsIden::AssetName, name)
        .value(AssetsIden::Ticker, ticker)
        .value(AssetsIden::AssetType, asset_type)
        .value(AssetsIden::BasePairId, base_pair_id)
        .and_where(Expr::col(AssetsIden::Id).eq(asset_id))
        .and_where(Expr::col(AssetsIden::UserId).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn set_user_asset_isin(asset_id: i32, user_id: Uuid, isin: String) -> DbQueryWithValues {
    Query::update()
        .table(AssetsIden::Table)
        .value(AssetsIden::Isin, isin)
        .and_where(Expr::col(AssetsIden::Id).eq(asset_id))
        .and_where(Expr::col(AssetsIden::UserId).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_asset_pair_user_metadata(pair_id: i32) -> DbQueryWithValues {
    Query::select()
        .column(AssetPairUserMetadataIden::Exchange)
        .from(AssetPairUserMetadataIden::Table)
        .and_where(Expr::col(AssetPairUserMetadataIden::Id).eq(pair_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn upsert_asset_pair_user_metadata(pair_id: i32, exchange: String) -> DbQueryWithValues {
    Query::insert()
        .into_table(AssetPairUserMetadataIden::Table)
        .columns([
            AssetPairUserMetadataIden::Id,
            AssetPairUserMetadataIden::Exchange,
        ])
        .values_panic([pair_id.into(), exchange.clone().into()])
        .on_conflict(
            OnConflict::column(AssetPairUserMetadataIden::Id)
                .update_column(AssetPairUserMetadataIden::Exchange)
                .to_owned(),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_history_by_asset(asset_id: i32) -> DbQueryWithValues {
    let pair_ids_subquery = Query::select()
        .column(AssetPairsIden::Id)
        .from(AssetPairsIden::Table)
        .and_where(
            Expr::col(AssetPairsIden::Pair1)
                .eq(asset_id)
                .or(Expr::col(AssetPairsIden::Pair2).eq(asset_id)),
        )
        .to_owned();

    Query::delete()
        .from_table(AssetHistoryIden::Table)
        .and_where(Expr::col(AssetHistoryIden::PairId).in_subquery(pair_ids_subquery))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_user_metadata_by_asset(asset_id: i32) -> DbQueryWithValues {
    let pair_ids_subquery = Query::select()
        .column(AssetPairsIden::Id)
        .from(AssetPairsIden::Table)
        .and_where(
            Expr::col(AssetPairsIden::Pair1)
                .eq(asset_id)
                .or(Expr::col(AssetPairsIden::Pair2).eq(asset_id)),
        )
        .to_owned();

    Query::delete()
        .from_table(AssetPairUserMetadataIden::Table)
        .and_where(Expr::col(AssetPairUserMetadataIden::Id).in_subquery(pair_ids_subquery))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_shared_metadata_by_asset(asset_id: i32) -> DbQueryWithValues {
    let pair_ids_subquery = Query::select()
        .column(AssetPairsIden::Id)
        .from(AssetPairsIden::Table)
        .and_where(
            Expr::col(AssetPairsIden::Pair1)
                .eq(asset_id)
                .or(Expr::col(AssetPairsIden::Pair2).eq(asset_id)),
        )
        .to_owned();

    Query::delete()
        .from_table(AssetPairSharedMetadataIden::Table)
        .and_where(Expr::col(AssetPairSharedMetadataIden::Id).in_subquery(pair_ids_subquery))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pairs_by_asset(asset_id: i32) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetPairsIden::Table)
        .and_where(
            Expr::col(AssetPairsIden::Pair1)
                .eq(asset_id)
                .or(Expr::col(AssetPairsIden::Pair2).eq(asset_id)),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_by_id_and_user(asset_id: i32, user_id: Uuid) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetsIden::Table)
        .and_where(Expr::col(AssetsIden::Id).eq(asset_id))
        .and_where(Expr::col(AssetsIden::UserId).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_rates_in_range(
    pair_id: i32,
    start: OffsetDateTime,
    end: OffsetDateTime,
) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetHistoryIden::Table)
        .and_where(Expr::col(AssetHistoryIden::PairId).eq(pair_id))
        .and_where(Expr::col(AssetHistoryIden::RecordedAt).between(start, end))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_rates_by_pair_id(pair_id: i32) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetHistoryIden::Table)
        .and_where(Expr::col(AssetHistoryIden::PairId).eq(pair_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_user_metadata_by_pair_id(pair_id: i32) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetPairUserMetadataIden::Table)
        .and_where(Expr::col(AssetPairUserMetadataIden::Id).eq(pair_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_shared_metadata_by_pair_id(pair_id: i32) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetPairSharedMetadataIden::Table)
        .and_where(Expr::col(AssetPairSharedMetadataIden::Id).eq(pair_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_asset_pair_by_id(pair_id: i32) -> DbQueryWithValues {
    Query::delete()
        .from_table(AssetPairsIden::Table)
        .and_where(Expr::col(AssetPairsIden::Id).eq(pair_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_held_asset_pair_details(has_rates: bool) -> DbQueryWithValues {
    let base_asset = Alias::new("base_asset");

    let exists_subquery = Expr::exists(
        Query::select()
            .expr(Expr::val(1))
            .from(AssetHistoryIden::Table)
            .and_where(
                Expr::col((AssetHistoryIden::Table, AssetHistoryIden::PairId))
                    .equals((AssetPairsIden::Table, AssetPairsIden::Id)),
            )
            .limit(1)
            .to_owned(),
    );

    let rates_filter = if has_rates {
        exists_subquery
    } else {
        exists_subquery.not()
    };

    Query::select()
        .distinct()
        .expr_as(
            Expr::col((AssetPairsIden::Table, AssetPairsIden::Id)),
            Alias::new("pair_id"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Symbol)),
            Alias::new("asset_symbol"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Ticker)),
            Alias::new("asset_ticker"),
        )
        .expr_as(
            Expr::col((base_asset.clone(), AssetsIden::Ticker)),
            Alias::new("base_ticker"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::AssetType)),
            Alias::new("asset_type"),
        )
        .expr_as(
            Expr::col((base_asset.clone(), AssetsIden::AssetType)),
            Alias::new("base_asset_type"),
        )
        .from(EntryIden::Table)
        .inner_join(
            AssetsIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::Id))
                .equals((EntryIden::Table, EntryIden::AssetId)),
        )
        .inner_join(
            AssetPairsIden::Table,
            Cond::all()
                .add(
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1))
                        .equals((AssetsIden::Table, AssetsIden::Id)),
                )
                .add(
                    Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2))
                        .equals((AssetsIden::Table, AssetsIden::BasePairId)),
                ),
        )
        .join_as(
            sea_query::JoinType::InnerJoin,
            AssetsIden::Table,
            base_asset.clone(),
            Expr::col((base_asset.clone(), AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair2)),
        )
        .and_where(Expr::col((AssetsIden::Table, AssetsIden::UserId)).is_null())
        .and_where(rates_filter)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_currency_cross_pairs(
    tickers: Vec<String>,
    has_rates: bool,
    currency_type: i32,
) -> DbQueryWithValues {
    let base_asset = Alias::new("base_asset");

    let exists_subquery = Expr::exists(
        Query::select()
            .expr(Expr::val(1))
            .from(AssetHistoryIden::Table)
            .and_where(
                Expr::col((AssetHistoryIden::Table, AssetHistoryIden::PairId))
                    .equals((AssetPairsIden::Table, AssetPairsIden::Id)),
            )
            .limit(1)
            .to_owned(),
    );

    let rates_filter = if has_rates {
        exists_subquery
    } else {
        exists_subquery.not()
    };

    Query::select()
        .expr_as(
            Expr::col((AssetPairsIden::Table, AssetPairsIden::Id)),
            Alias::new("pair_id"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Symbol)),
            Alias::new("asset_symbol"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Ticker)),
            Alias::new("asset_ticker"),
        )
        .expr_as(
            Expr::col((base_asset.clone(), AssetsIden::Ticker)),
            Alias::new("base_ticker"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::AssetType)),
            Alias::new("asset_type"),
        )
        .expr_as(
            Expr::col((base_asset.clone(), AssetsIden::AssetType)),
            Alias::new("base_asset_type"),
        )
        .from(AssetPairsIden::Table)
        .inner_join(
            AssetsIden::Table,
            Expr::col((AssetsIden::Table, AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair1)),
        )
        .join_as(
            sea_query::JoinType::InnerJoin,
            AssetsIden::Table,
            base_asset.clone(),
            Expr::col((base_asset.clone(), AssetsIden::Id))
                .equals((AssetPairsIden::Table, AssetPairsIden::Pair2)),
        )
        .and_where(Expr::col((AssetsIden::Table, AssetsIden::AssetType)).eq(currency_type))
        .and_where(Expr::col((base_asset.clone(), AssetsIden::AssetType)).eq(currency_type))
        .and_where(Expr::col((AssetsIden::Table, AssetsIden::Ticker)).is_in(&tickers))
        .and_where(Expr::col((base_asset.clone(), AssetsIden::Ticker)).is_in(&tickers))
        .and_where(
            Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair1))
                .ne(Expr::col((AssetPairsIden::Table, AssetPairsIden::Pair2))),
        )
        .and_where(rates_filter)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_asset_refs(params: GetAssetRefsParams) -> DbQueryWithValues {
    let matches_ref = match params.search_type {
        GetAssetRefsSearchType::ByTickers(tickers) => {
            Expr::col((AssetsIden::Table, AssetsIden::Ticker)).eq(PgFunc::any(Expr::val(tickers)))
        }
        GetAssetRefsSearchType::ByTickersSymbolsIsinsOrIds { refs, ids } => {
            let tickers: Vec<String> = refs
                .iter()
                .map(|asset_ref| asset_ref.to_lowercase())
                .collect();
            let isins: Vec<String> = refs
                .iter()
                .map(|asset_ref| asset_ref.to_uppercase())
                .collect();
            Expr::expr(Func::lower(Expr::col((
                AssetsIden::Table,
                AssetsIden::Ticker,
            ))))
            .eq(PgFunc::any(Expr::val(tickers)))
            .or(Expr::col((AssetsIden::Table, AssetsIden::Isin)).eq(PgFunc::any(Expr::val(isins))))
            .or(Expr::col((AssetsIden::Table, AssetsIden::Id)).eq(PgFunc::any(Expr::val(ids))))
        }
        GetAssetRefsSearchType::ByNames(names) => {
            Expr::col((AssetsIden::Table, AssetsIden::AssetName)).eq(PgFunc::any(Expr::val(names)))
        }
    };
    let mut query = Query::select();
    query
        .column((AssetsIden::Table, AssetsIden::Id))
        .column((AssetsIden::Table, AssetsIden::Ticker))
        .column((AssetsIden::Table, AssetsIden::Exchange))
        .column((AssetsIden::Table, AssetsIden::AssetName))
        .column((AssetsIden::Table, AssetsIden::Isin))
        .column((AssetsIden::Table, AssetsIden::AssetType))
        .column((AssetsIden::Table, AssetsIden::BasePairId))
        .from(AssetsIden::Table)
        .apply(with_base_ticker)
        .and_where(matches_ref)
        .and_where(
            Expr::col((AssetsIden::Table, AssetsIden::UserId))
                .is_null()
                .or(Expr::col((AssetsIden::Table, AssetsIden::UserId)).eq(params.user_id)),
        )
        .order_by((AssetsIden::Table, AssetsIden::Id), Order::Asc);
    if let Some(asset_type) = params.asset_type {
        query.and_where(Expr::col((AssetsIden::Table, AssetsIden::AssetType)).eq(asset_type));
    }
    query.build_sqlx(PostgresQueryBuilder).into()
}

#[macros::named_query]
pub fn get_exchange_currencies(exchanges: Vec<String>) -> DbQueryWithValues {
    Query::select()
        .column(AssetsIden::Exchange)
        .column(AssetsIden::BasePairId)
        .expr_as(
            Func::count(Expr::col(AssetsIden::Id)),
            Alias::new("listings"),
        )
        .from(AssetsIden::Table)
        .and_where(Expr::col(AssetsIden::UserId).is_null())
        .and_where(Expr::col(AssetsIden::BasePairId).is_not_null())
        .and_where(Expr::col(AssetsIden::Exchange).eq(PgFunc::any(Expr::val(exchanges))))
        .add_group_by([
            Expr::col(AssetsIden::Exchange).into(),
            Expr::col(AssetsIden::BasePairId).into(),
        ])
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
