use std::collections::HashMap;

use shared::view_models::{
    base_models::search::{CombinedTransactionsPage, CounterpartiesPage},
    transactions::{
        base_models::{
            metadata_lookup::MetadataLookupTables,
            transaction_base::IdentifiableTransactionBaseWithIdentifiableEntries,
        },
        get_transaction_group::GetTransactionGroupLineResponseViewModel,
        get_transactions::CombinedTransactionItemViewModel,
        transaction_types::{
            RequiredIdentifiableTransactionWithIdentifiableEntries as TxEnum,
            RequiredTransactionWithIdentifiableEntries as ReqTxEnum, TransactionWithId,
        },
    },
};

use crate::models::{TransactionCandidate, TransactionListItem, TransactionsPage};

const SEARCH_PAGE_SIZE: u32 = 25;

pub fn build_search_transactions_path(user_id: &str, query: &str, cursor: Option<&str>) -> String {
    let mut path = format!("/api/users/{user_id}/transactions?limit={SEARCH_PAGE_SIZE}");
    if !query.is_empty() {
        path.push_str(&format!("&query={}", urlencoding::encode(query)));
    }
    if let Some(cursor) = cursor {
        path.push_str(&format!("&cursor={}", urlencoding::encode(cursor)));
    }
    path
}

pub fn extract_page(body: &str) -> Result<TransactionsPage, String> {
    let page: CombinedTransactionsPage = serde_json::from_str(body).map_err(|e| e.to_string())?;
    let tables = &page.lookup_tables;

    let items = page
        .results
        .iter()
        .map(|item| match item {
            CombinedTransactionItemViewModel::Individual(ind) => {
                to_list_item(&ind.transaction, tables)
            }
            CombinedTransactionItemViewModel::Group(grp) => group_to_list_item(&grp.group, tables),
        })
        .collect();

    Ok(TransactionsPage {
        items,
        has_more: page.has_more,
        next_cursor: page.next_cursor.map(|u| u.to_string()),
        total_results: page.total_results,
    })
}

pub fn build_search_counterparties_path(user_id: &str, query: &str) -> String {
    let mut path = format!("/api/users/{user_id}/counterparties?limit={SEARCH_PAGE_SIZE}");
    if !query.is_empty() {
        path.push_str(&format!("&query={}", urlencoding::encode(query)));
    }
    path
}

pub fn extract_counterparties(body: &str) -> Result<Vec<String>, String> {
    let page: CounterpartiesPage = serde_json::from_str(body).map_err(|e| e.to_string())?;
    Ok(page
        .results
        .into_iter()
        .map(|name| name.into_inner())
        .collect())
}

fn map_visibility(
    v: &shared::view_models::transactions::base_models::visibility::TransactionVisibility,
) -> crate::models::TransactionVisibility {
    use shared::view_models::transactions::base_models::visibility::TransactionVisibility as Vm;
    match v {
        Vm::Default => crate::models::TransactionVisibility::Default,
        Vm::Ghost => crate::models::TransactionVisibility::Ghost,
        Vm::Hidden => crate::models::TransactionVisibility::Hidden,
    }
}

fn tx_visibility(tx: &TxEnum) -> crate::models::TransactionVisibility {
    macro_rules! vis {
        ($($variant:ident),+) => {
            match tx { $(TxEnum::$variant(t) => map_visibility(&t.base.visibility),)+ }
        };
    }
    vis!(
        RegularTransaction,
        CashTransferOut,
        CashTransferIn,
        CashDividend,
        AssetTransferOut,
        AssetTransferIn,
        AssetTrade,
        AssetSale,
        AssetPurchase,
        AssetDividend,
        AssetBalanceTransfer,
        AccountFees,
        CashBalanceTransfer,
        Interest,
        CurrencyExchange
    )
}

pub(crate) fn to_list_item(tx: &TxEnum, tables: &MetadataLookupTables) -> TransactionListItem {
    let (id, date, tx_type, desc, cat_id, entries) = flatten(tx);
    let counterparty = match tx {
        TxEnum::CashTransferIn(t) => t.counterparty.as_ref(),
        TxEnum::CashTransferOut(t) => t.counterparty.as_ref(),
        TxEnum::AssetTransferIn(t) => t.counterparty.as_ref(),
        TxEnum::AssetTransferOut(t) => t.counterparty.as_ref(),
        _ => None,
    };
    build_list_item(
        id,
        date,
        tx_type,
        desc,
        counterparty.map(|name| name.as_str().to_string()),
        cat_id,
        entries,
        tx_visibility(tx),
        tables,
    )
}

/// Build a list item for the update-individual-transaction response, which returns the
/// variant without a top-level transaction_id (the caller already has it from the URL).
pub(crate) fn to_list_item_with_id(
    transaction_id: String,
    tx: &ReqTxEnum,
    tables: &MetadataLookupTables,
) -> TransactionListItem {
    let (date, tx_type, desc, cat_id, entries) = flatten_required(tx);
    let counterparty = match tx {
        ReqTxEnum::CashTransferIn(t) => t.counterparty.as_ref(),
        ReqTxEnum::CashTransferOut(t) => t.counterparty.as_ref(),
        ReqTxEnum::AssetTransferIn(t) => t.counterparty.as_ref(),
        ReqTxEnum::AssetTransferOut(t) => t.counterparty.as_ref(),
        _ => None,
    };
    build_list_item(
        transaction_id,
        date,
        tx_type,
        desc,
        counterparty.map(|name| name.as_str().to_string()),
        cat_id,
        entries,
        crate::models::TransactionVisibility::Default,
        tables,
    )
}

#[allow(clippy::too_many_arguments)]
fn build_list_item(
    id: String,
    date: i64,
    tx_type: &str,
    desc: Option<String>,
    counterparty: Option<String>,
    cat_id: Option<i32>,
    entries: Vec<ET>,
    visibility: crate::models::TransactionVisibility,
    tables: &MetadataLookupTables,
) -> TransactionListItem {
    let first = entries.first();
    let secondary_account_name = entries
        .get(1)
        .filter(|second| first.map(|f| f.0 != second.0).unwrap_or(true))
        .and_then(|e| find_account(tables, &e.0));

    TransactionListItem {
        id,
        date,
        description: desc.unwrap_or_else(|| untitled_description(tx_type, counterparty.as_deref())),
        transaction_type: tx_type.to_string(),
        type_label: type_label(tx_type).to_string(),
        amount_display: primary_display(&entries, tables),
        secondary_amount_display: secondary_display(&entries, tables),
        account_name: first
            .and_then(|e| find_account(tables, &e.0))
            .unwrap_or_default(),
        secondary_account_name,
        counterparty,
        asset_display: first
            .and_then(|e| find_asset_display(tables, e.1))
            .unwrap_or_default(),
        category_name: cat_id
            .and_then(|id| find_category(tables, id))
            .unwrap_or_default(),
        category_id: cat_id,
        category_icon: cat_id
            .and_then(|id| find_category_icon(tables, id))
            .unwrap_or_default(),
        visibility,
        is_group: false,
        group_size: 1,
        children: vec![],
    }
}

pub(crate) type ET = (String, i32, f64, bool);

fn entry<I>(
    e: &shared::view_models::transactions::base_models::account_asset_entry::IdentifiableAccountAssetEntry<I>,
    out: bool,
) -> ET {
    (
        e.entry.account_id.0.to_string(),
        e.entry.asset_id.0,
        e.entry.amount.0.to_string().parse().unwrap_or(0.0),
        out,
    )
}

fn flatten_required(tx: &ReqTxEnum) -> (i64, &str, Option<String>, Option<i32>, Vec<ET>) {
    macro_rules! base {
        ($t:expr, $type:expr, $entries:expr) => {
            ($t.base.date.unix_timestamp(), $type, None, None, $entries)
        };
    }

    match tx {
        ReqTxEnum::RegularTransaction(t) => (
            t.base.date.unix_timestamp(),
            "regular",
            t.description.as_ref().map(|d| d.as_str().to_string()),
            Some(t.category_id.0),
            vec![entry(&t.entry, false)],
        ),
        ReqTxEnum::CashTransferIn(t) => base!(t, "cash_transfer_in", vec![entry(&t.entry, false)]),
        ReqTxEnum::CashTransferOut(t) => base!(t, "cash_transfer_out", vec![entry(&t.entry, true)]),
        ReqTxEnum::CashDividend(t) => base!(t, "cash_dividend", vec![entry(&t.entry, false)]),
        ReqTxEnum::AssetDividend(t) => base!(t, "asset_dividend", vec![entry(&t.entry, false)]),
        ReqTxEnum::AssetTransferIn(t) => {
            base!(t, "asset_transfer_in", vec![entry(&t.entry, false)])
        }
        ReqTxEnum::AssetTransferOut(t) => {
            base!(t, "asset_transfer_out", vec![entry(&t.entry, true)])
        }
        ReqTxEnum::AccountFees(t) => base!(t, "account_fees", vec![entry(&t.entry, true)]),
        ReqTxEnum::Interest(t) => base!(t, "interest", vec![entry(&t.entry, false)]),
        ReqTxEnum::AssetPurchase(t) => base!(
            t,
            "asset_purchase",
            vec![
                entry(&t.cash_outgoings_change, true),
                entry(&t.purchase_change, false)
            ]
        ),
        ReqTxEnum::AssetSale(t) => base!(
            t,
            "asset_sale",
            vec![entry(&t.sale_entry, true), entry(&t.proceeds_entry, false)]
        ),
        ReqTxEnum::AssetTrade(t) => base!(
            t,
            "asset_trade",
            vec![
                entry(&t.outgoing_entry, true),
                entry(&t.incoming_entry, false)
            ]
        ),
        ReqTxEnum::CurrencyExchange(t) => base!(
            t,
            "currency_exchange",
            vec![
                entry(&t.outgoing_entry, true),
                entry(&t.incoming_entry, false)
            ]
        ),
        ReqTxEnum::AssetBalanceTransfer(t) => base!(
            t,
            "asset_balance_transfer",
            vec![
                entry(&t.outgoing_change, true),
                entry(&t.incoming_change, false)
            ]
        ),
        ReqTxEnum::CashBalanceTransfer(t) => base!(
            t,
            "cash_balance_transfer",
            vec![
                entry(&t.outgoing_change, true),
                entry(&t.incoming_change, false)
            ]
        ),
    }
}

pub(crate) fn flatten_identifiable(
    tx: &TransactionWithId,
) -> (i64, &str, Option<String>, Option<i32>, Vec<ET>) {
    macro_rules! base {
        ($t:expr, $type:expr, $entries:expr) => {
            (
                $t.base.base.date.unix_timestamp(),
                $type,
                None,
                None,
                $entries,
            )
        };
    }

    match tx {
        TransactionWithId::RegularTransaction(t) => (
            t.base.base.date.unix_timestamp(),
            "regular",
            t.description.as_ref().map(|d| d.as_str().to_string()),
            Some(t.category_id.0),
            vec![entry(&t.entry, false)],
        ),
        TransactionWithId::CashTransferIn(t) => {
            base!(t, "cash_transfer_in", vec![entry(&t.entry, false)])
        }
        TransactionWithId::CashTransferOut(t) => {
            base!(t, "cash_transfer_out", vec![entry(&t.entry, true)])
        }
        TransactionWithId::CashDividend(t) => {
            base!(t, "cash_dividend", vec![entry(&t.entry, false)])
        }
        TransactionWithId::AssetDividend(t) => {
            base!(t, "asset_dividend", vec![entry(&t.entry, false)])
        }
        TransactionWithId::AssetTransferIn(t) => {
            base!(t, "asset_transfer_in", vec![entry(&t.entry, false)])
        }
        TransactionWithId::AssetTransferOut(t) => {
            base!(t, "asset_transfer_out", vec![entry(&t.entry, true)])
        }
        TransactionWithId::AccountFees(t) => base!(t, "account_fees", vec![entry(&t.entry, true)]),
        TransactionWithId::Interest(t) => base!(t, "interest", vec![entry(&t.entry, false)]),
        TransactionWithId::AssetPurchase(t) => base!(
            t,
            "asset_purchase",
            vec![
                entry(&t.cash_outgoings_change, true),
                entry(&t.purchase_change, false)
            ]
        ),
        TransactionWithId::AssetSale(t) => base!(
            t,
            "asset_sale",
            vec![entry(&t.sale_entry, true), entry(&t.proceeds_entry, false)]
        ),
        TransactionWithId::AssetTrade(t) => base!(
            t,
            "asset_trade",
            vec![
                entry(&t.outgoing_entry, true),
                entry(&t.incoming_entry, false)
            ]
        ),
        TransactionWithId::CurrencyExchange(t) => base!(
            t,
            "currency_exchange",
            vec![
                entry(&t.outgoing_entry, true),
                entry(&t.incoming_entry, false)
            ]
        ),
        TransactionWithId::AssetBalanceTransfer(t) => base!(
            t,
            "asset_balance_transfer",
            vec![
                entry(&t.outgoing_change, true),
                entry(&t.incoming_change, false)
            ]
        ),
        TransactionWithId::CashBalanceTransfer(t) => base!(
            t,
            "cash_balance_transfer",
            vec![
                entry(&t.outgoing_change, true),
                entry(&t.incoming_change, false)
            ]
        ),
    }
}

pub(crate) fn transaction_base(
    tx: &TransactionWithId,
) -> &IdentifiableTransactionBaseWithIdentifiableEntries {
    macro_rules! base_of {
        ($($variant:ident),*) => {
            match tx {
                $(TransactionWithId::$variant(t) => &t.base,)*
            }
        };
    }
    base_of!(
        RegularTransaction,
        CashTransferOut,
        CashTransferIn,
        CashDividend,
        AssetTransferOut,
        AssetTransferIn,
        AssetTrade,
        AssetSale,
        AssetPurchase,
        AssetDividend,
        AssetBalanceTransfer,
        AccountFees,
        CashBalanceTransfer,
        Interest,
        CurrencyExchange
    )
}

pub(crate) fn transaction_candidate(
    transaction: &TransactionWithId,
    tables: &MetadataLookupTables,
    amount_display: impl FnOnce(&[ET]) -> String,
) -> Result<TransactionCandidate, String> {
    let id = transaction_base(transaction)
        .transaction_id
        .0
        .ok_or("a candidate transaction has no id")?;
    let (date, _, description, category_id, entries) = flatten_identifiable(transaction);
    Ok(TransactionCandidate {
        id: id.to_string(),
        date,
        description,
        account_name: entries
            .first()
            .and_then(|entry| find_account(tables, &entry.0))
            .unwrap_or_default(),
        amount_display: amount_display(&entries),
        category_name: category_id.and_then(|id| find_category(tables, id)),
        category_icon: category_id.and_then(|id| find_category_icon(tables, id)),
    })
}

fn flatten(tx: &TxEnum) -> (String, i64, &str, Option<String>, Option<i32>, Vec<ET>) {
    macro_rules! base {
        ($t:expr, $type:expr, $entries:expr) => {
            (
                $t.base.transaction_id.0.to_string(),
                $t.base.base.date.unix_timestamp(),
                $type,
                None,
                None,
                $entries,
            )
        };
    }

    match tx {
        TxEnum::RegularTransaction(t) => (
            t.base.transaction_id.0.to_string(),
            t.base.base.date.unix_timestamp(),
            "regular",
            t.description.as_ref().map(|d| d.as_str().to_string()),
            Some(t.category_id.0),
            vec![entry(&t.entry, false)],
        ),
        TxEnum::CashTransferIn(t) => base!(t, "cash_transfer_in", vec![entry(&t.entry, false)]),
        TxEnum::CashTransferOut(t) => base!(t, "cash_transfer_out", vec![entry(&t.entry, true)]),
        TxEnum::CashDividend(t) => base!(t, "cash_dividend", vec![entry(&t.entry, false)]),
        TxEnum::AssetDividend(t) => base!(t, "asset_dividend", vec![entry(&t.entry, false)]),
        TxEnum::AssetTransferIn(t) => base!(t, "asset_transfer_in", vec![entry(&t.entry, false)]),
        TxEnum::AssetTransferOut(t) => base!(t, "asset_transfer_out", vec![entry(&t.entry, true)]),
        TxEnum::AccountFees(t) => base!(t, "account_fees", vec![entry(&t.entry, true)]),
        TxEnum::Interest(t) => base!(t, "interest", vec![entry(&t.entry, false)]),
        TxEnum::AssetPurchase(t) => base!(
            t,
            "asset_purchase",
            vec![
                entry(&t.cash_outgoings_change, true),
                entry(&t.purchase_change, false)
            ]
        ),
        TxEnum::AssetSale(t) => base!(
            t,
            "asset_sale",
            vec![entry(&t.sale_entry, true), entry(&t.proceeds_entry, false)]
        ),
        TxEnum::AssetTrade(t) => base!(
            t,
            "asset_trade",
            vec![
                entry(&t.outgoing_entry, true),
                entry(&t.incoming_entry, false)
            ]
        ),
        TxEnum::CurrencyExchange(t) => base!(
            t,
            "currency_exchange",
            vec![
                entry(&t.outgoing_entry, true),
                entry(&t.incoming_entry, false)
            ]
        ),
        TxEnum::AssetBalanceTransfer(t) => base!(
            t,
            "asset_balance_transfer",
            vec![
                entry(&t.outgoing_change, true),
                entry(&t.incoming_change, false)
            ]
        ),
        TxEnum::CashBalanceTransfer(t) => base!(
            t,
            "cash_balance_transfer",
            vec![
                entry(&t.outgoing_change, true),
                entry(&t.incoming_change, false)
            ]
        ),
    }
}

fn group_to_list_item(
    grp: &GetTransactionGroupLineResponseViewModel,
    tables: &MetadataLookupTables,
) -> TransactionListItem {
    let tg = &grp.transaction_group;
    let group_size = tg.group.transactions.len() as u32;

    let mut totals: HashMap<String, f64> = HashMap::new();
    for child in &tg.group.transactions {
        for (_, asset_id, amount, _) in &flatten(child).5 {
            *totals.entry(find_ticker(tables, *asset_id)).or_default() += *amount;
        }
    }

    let mut sorted: Vec<_> = totals.into_iter().collect();
    sorted.sort_by(|a, b| {
        b.1.abs()
            .partial_cmp(&a.1.abs())
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    let amount_display = match sorted.len() {
        0 => String::new(),
        1 | 2 => sorted
            .iter()
            .map(|(t, a)| fmt(*a, t))
            .collect::<Vec<_>>()
            .join(", "),
        _ => format!(
            "{} +{} more",
            sorted
                .iter()
                .take(2)
                .map(|(t, a)| fmt(*a, t))
                .collect::<Vec<_>>()
                .join(", "),
            sorted.len() - 2
        ),
    };

    let children: Vec<TransactionListItem> = tg
        .group
        .transactions
        .iter()
        .map(|c| to_list_item(c, tables))
        .collect();

    TransactionListItem {
        id: tg.group_id.0.to_string(),
        date: tg.group.date.unix_timestamp(),
        description: tg.group.description.as_str().to_string(),
        transaction_type: "group".to_string(),
        type_label: format!("Group · {group_size}"),
        amount_display,
        secondary_amount_display: None,
        account_name: tg
            .group
            .transactions
            .iter()
            .find_map(|c| {
                flatten(c)
                    .5
                    .first()
                    .and_then(|e| find_account(tables, &e.0))
            })
            .unwrap_or_default(),
        secondary_account_name: None,
        counterparty: None,
        asset_display: String::new(),
        category_name: find_category(tables, tg.group.category_id.0).unwrap_or_default(),
        category_id: Some(tg.group.category_id.0),
        // Groups keep their dedicated "layers" glyph rather than a category icon.
        category_icon: String::new(),
        visibility: if children_visible_all_ghost(&children) {
            crate::models::TransactionVisibility::Ghost
        } else {
            crate::models::TransactionVisibility::Default
        },
        is_group: true,
        group_size,
        children,
    }
}

fn children_visible_all_ghost(children: &[TransactionListItem]) -> bool {
    !children.is_empty()
        && children
            .iter()
            .all(|c| c.visibility == crate::models::TransactionVisibility::Ghost)
}

pub(crate) fn find_account(t: &MetadataLookupTables, id: &str) -> Option<String> {
    t.accounts
        .iter()
        .find(|a| a.account_id.0.to_string() == id)
        .map(|a| a.account.name.as_str().to_string())
}

pub(crate) fn find_asset_display(t: &MetadataLookupTables, id: i32) -> Option<String> {
    t.assets.iter().find(|a| a.asset_id.0 == id).map(|a| {
        let tk = a.asset.ticker.as_str();
        let nm = a.asset.name.as_str();
        if nm.is_empty() {
            tk.to_string()
        } else if is_physical_asset(a.asset.asset_type.0) {
            nm.to_string()
        } else {
            format!("{tk} — {nm}")
        }
    })
}

const REAL_ESTATE: i32 = 8;
const VEHICLES: i32 = 9;

/// Houses and cars are held as one unit under a generated ticker, so they read by name.
fn is_physical_asset(asset_type: i32) -> bool {
    matches!(asset_type, REAL_ESTATE | VEHICLES)
}

fn entry_display(tables: &MetadataLookupTables, asset_id: i32, amount: f64) -> String {
    match tables.assets.iter().find(|a| a.asset_id.0 == asset_id) {
        Some(a) if is_physical_asset(a.asset.asset_type.0) => a.asset.name.as_str().to_string(),
        _ => fmt(amount, &find_ticker(tables, asset_id)),
    }
}

pub(crate) fn find_ticker(t: &MetadataLookupTables, id: i32) -> String {
    t.assets
        .iter()
        .find(|a| a.asset_id.0 == id)
        .map(|a| a.asset.ticker.as_str().to_string())
        .unwrap_or_else(|| "?".into())
}

pub(crate) fn find_category(t: &MetadataLookupTables, id: i32) -> Option<String> {
    t.categories
        .iter()
        .find(|c| c.id.0 == id)
        .map(|c| c.category.category.as_str().to_string())
}

pub(crate) fn find_category_icon(t: &MetadataLookupTables, id: i32) -> Option<String> {
    t.categories
        .iter()
        .find(|c| c.id.0 == id)
        .map(|c| c.category.icon.as_str().to_string())
}

/// The headline amount: the whole amount for single-entry transactions, or the
/// outgoing leg for two-entry transactions (purchase/sale/trade).
pub(crate) fn primary_display(entries: &[ET], tables: &MetadataLookupTables) -> String {
    match entries.first() {
        None => String::new(),
        Some(e) => entry_display(tables, e.1, e.2),
    }
}

/// The incoming leg for two-entry transactions; `None` for single-entry.
pub(crate) fn secondary_display(entries: &[ET], tables: &MetadataLookupTables) -> Option<String> {
    entries.get(1).map(|e| entry_display(tables, e.1, e.2))
}

pub(crate) fn type_label(t: &str) -> &str {
    match t {
        "asset_purchase" => "Asset Buy",
        "asset_sale" => "Asset Sell",
        "cash_transfer_in" => "Cash In",
        "cash_transfer_out" => "Cash Out",
        "cash_dividend" | "asset_dividend" => "Dividend",
        "asset_trade" => "Trade",
        "asset_transfer_in" => "Transfer In",
        "asset_transfer_out" => "Transfer Out",
        "asset_balance_transfer" => "Balance Transfer",
        "cash_balance_transfer" => "Cash Balance Transfer",
        "account_fees" => "Fees",
        "interest" => "Interest",
        "currency_exchange" => "Currency Exchange",
        "regular" => "Transaction",
        other => other,
    }
}

pub(crate) fn untitled_description(tx_type: &str, counterparty: Option<&str>) -> String {
    let Some(name) = counterparty else {
        return type_label(tx_type).to_string();
    };
    let direction = match tx_type {
        "cash_transfer_out" | "asset_transfer_out" => "to",
        _ => "from",
    };
    format!("{} {direction} {name}", type_label(tx_type))
}

fn fmt(amount: f64, ticker: &str) -> String {
    crate::money::format_money(amount, ticker.to_string(), false)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lookup_with_assets(assets: &[(i32, &str, &str, i32)]) -> MetadataLookupTables {
        use shared::view_models::assets::base_models::{
            asset::{Asset, IdentifiableAsset},
            asset_id::RequiredAssetId,
            asset_name::AssetName,
            asset_ticker::AssetTicker,
            asset_type_id::RequiredAssetTypeId,
        };
        MetadataLookupTables {
            assets: assets
                .iter()
                .map(|&(id, ticker, name, asset_type)| IdentifiableAsset {
                    asset_id: RequiredAssetId(id),
                    asset: Asset {
                        ticker: AssetTicker::from_trusted(ticker.to_string()),
                        name: AssetName::from_trusted(name.to_string()),
                        asset_type: RequiredAssetTypeId(asset_type),
                    },
                })
                .collect(),
            ..Default::default()
        }
    }

    #[test]
    fn houses_and_cars_read_by_name_without_units() {
        let tables = lookup_with_assets(&[
            (1, "CAR-A98E8D4C", "Golf GTI", 9),
            (2, "HOME-30D7F2E7", "Flat 12", 8),
            (3, "GBP", "Pound Sterling", 1),
            (4, "VWCE.XETRA", "Vanguard FTSE All-World", 5),
        ]);
        assert_eq!(entry_display(&tables, 1, 1.0), "Golf GTI");
        assert_eq!(entry_display(&tables, 2, 1.0), "Flat 12");
        assert_eq!(entry_display(&tables, 3, -12.5), "-£12.50");
        assert_eq!(find_asset_display(&tables, 1).as_deref(), Some("Golf GTI"));
        assert_eq!(
            find_asset_display(&tables, 4).as_deref(),
            Some("VWCE.XETRA — Vanguard FTSE All-World")
        );
    }

    #[test]
    fn builds_search_path_with_encoded_query() {
        let path = build_search_transactions_path("u-1", "coffee & tea", None);
        assert_eq!(
            path,
            "/api/users/u-1/transactions?limit=25&query=coffee%20%26%20tea"
        );
    }

    #[test]
    fn builds_search_path_with_cursor() {
        let path = build_search_transactions_path("u-1", "rent", Some("cur-9"));
        assert_eq!(
            path,
            "/api/users/u-1/transactions?limit=25&query=rent&cursor=cur-9"
        );
    }

    #[test]
    fn escapes_percent_and_underscore_in_query() {
        let path = build_search_transactions_path("u-1", "50%_off", None);
        assert_eq!(path, "/api/users/u-1/transactions?limit=25&query=50%25_off");
    }

    #[test]
    fn builds_search_path_with_empty_query() {
        let path = build_search_transactions_path("u-1", "", None);
        assert_eq!(path, "/api/users/u-1/transactions?limit=25");
    }

    #[test]
    fn escapes_url_structural_characters_in_query() {
        let path = build_search_transactions_path("u-1", "a#b?c/d=e", None);
        assert_eq!(
            path,
            "/api/users/u-1/transactions?limit=25&query=a%23b%3Fc%2Fd%3De"
        );
    }

    #[test]
    fn escapes_unicode_query() {
        let path = build_search_transactions_path("u-1", "café", None);
        assert_eq!(path, "/api/users/u-1/transactions?limit=25&query=caf%C3%A9");
    }
}
