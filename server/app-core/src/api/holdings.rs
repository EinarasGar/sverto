use std::collections::{HashMap, HashSet};

use shared::view_models::portfolio::get_holdings::GetHoldingsResponseViewModel;
use shared::view_models::properties::base_models::property::PropertyKind as PropertyKindViewModel;
use shared::view_models::properties::get_properties::GetPropertiesResponseViewModel;
use uuid::Uuid;

use crate::api::accounts::{extract_accounts, is_liability_account_type};
use crate::models::{
    AccountCurrencyBalance, CurrencyAccount, HoldingItem, HoldingProperty, LiabilityItem,
    PortfolioFilterGroup, PortfolioFilterGroupKind, PortfolioFilterRow, PropertyKind,
};

const CURRENCIES: i32 = 1;

pub struct PortfolioHoldings {
    pub holdings: Vec<HoldingItem>,
    pub liabilities: Vec<LiabilityItem>,
    pub filter_groups: Vec<PortfolioFilterGroup>,
    pub excluded_account_ids: Vec<Uuid>,
}

/// `hidden` is the saved set. An id only takes effect while it is a row of `filter_groups`, so a
/// saved id of a deleted account, or of a loan now linked to a property, excludes nothing.
pub fn extract_holdings(
    holdings_body: &str,
    properties_body: Option<&str>,
    accounts_body: Option<&str>,
    hidden: &HashSet<Uuid>,
) -> Result<PortfolioHoldings, String> {
    let resp: GetHoldingsResponseViewModel =
        serde_json::from_str(holdings_body).map_err(|e| e.to_string())?;
    let properties = properties_body
        .and_then(|body| serde_json::from_str::<GetPropertiesResponseViewModel>(body).ok())
        .map(|r| r.properties)
        .unwrap_or_default();
    let account_list = accounts_body
        .and_then(|body| extract_accounts(body).ok())
        .unwrap_or_default();
    let ownership_shares: HashMap<String, f64> = account_list
        .iter()
        .map(|a| (a.id.clone(), a.ownership_share))
        .collect();
    let ownership_share =
        |account_id: &str| ownership_shares.get(account_id).copied().unwrap_or(1.0);

    let accounts: HashMap<Uuid, _> = resp
        .lookup_tables
        .accounts
        .iter()
        .map(|a| (a.account_id.0, a))
        .collect();
    let account_name = |account_id: &Uuid| {
        accounts
            .get(account_id)
            .map(|a| a.account.name.as_str().to_string())
            .unwrap_or_default()
    };
    let assets: HashMap<i32, _> = resp
        .lookup_tables
        .assets
        .iter()
        .map(|a| (a.asset_id.0, a))
        .collect();
    let property_of_account: HashMap<Uuid, usize> = properties
        .iter()
        .enumerate()
        .flat_map(|(i, p)| {
            std::iter::once((p.account_id.0, i))
                .chain(p.loan_account_ids.iter().map(move |id| (id.0, i)))
        })
        .collect();

    let mut property_sums: Vec<Option<(f64, f64, f64)>> = vec![None; properties.len()];
    let mut liability_sums: HashMap<Uuid, f64> = HashMap::new();
    let mut account_sums: HashMap<Uuid, f64> = HashMap::new();
    let mut asset_sums: HashMap<i32, (Option<(f64, f64)>, Option<(f64, f64)>)> = HashMap::new();
    let mut unvalued_accounts: HashSet<Uuid> = HashSet::new();
    for row in &resp.holdings {
        let units = decimal_to_f64(&row.units);
        let value = row.value.as_ref().map(decimal_to_f64).unwrap_or(0.0);
        let account_id = row.account_id.0;
        if row.value.is_none() {
            unvalued_accounts.insert(account_id);
        }
        if let Some(&i) = property_of_account.get(&account_id) {
            let (asset_value, loan_balance, asset_units) =
                property_sums[i].get_or_insert((0.0, 0.0, 0.0));
            if account_id == properties[i].account_id.0 {
                *asset_value += value;
                if row.asset_id.0 == properties[i].asset_id.0 {
                    *asset_units += units;
                }
            } else {
                *loan_balance += value;
            }
        } else if accounts
            .get(&account_id)
            .is_some_and(|a| is_liability_account_type(a.account.account_type.0))
        {
            *liability_sums.entry(account_id).or_insert(0.0) += value;
        } else {
            *account_sums.entry(account_id).or_insert(0.0) += value;
            let (shown, hidden_part) = asset_sums.entry(row.asset_id.0).or_default();
            let part = if hidden.contains(&account_id) {
                hidden_part
            } else {
                shown
            };
            let (part_units, part_value) = part.get_or_insert((0.0, 0.0));
            *part_units += units;
            *part_value += value;
        }
    }
    let known =
        |account_id: &Uuid, value: f64| (!unvalued_accounts.contains(account_id)).then_some(value);

    let mut excluded_account_ids: Vec<Uuid> = account_sums
        .keys()
        .chain(liability_sums.keys())
        .filter(|id| hidden.contains(id))
        .copied()
        .collect();

    let mut holdings: Vec<HoldingItem> = asset_sums
        .into_iter()
        .map(|(asset_id, (shown, hidden_part))| {
            let asset = assets.get(&asset_id);
            let (units, value) = shown.or(hidden_part).unwrap_or_default();
            HoldingItem {
                asset_name: asset
                    .map(|a| a.asset.name.as_str().to_string())
                    .unwrap_or_default(),
                ticker: asset
                    .map(|a| a.asset.ticker.as_str().to_string())
                    .unwrap_or_default(),
                units,
                value,
                asset_type_id: asset.map(|a| a.asset.asset_type.0).unwrap_or(0),
                asset_id,
                property: None,
                hidden_value: shown.and(hidden_part).map_or(0.0, |(_, v)| v),
                hidden: shown.is_none(),
            }
        })
        .collect();

    let mut property_rows = Vec::new();
    for (p, sums) in properties.iter().zip(property_sums) {
        let is_hidden = hidden.contains(&p.account_id.0);
        let property_accounts =
            || std::iter::once(p.account_id.0).chain(p.loan_account_ids.iter().map(|id| id.0));
        if is_hidden {
            excluded_account_ids.extend(property_accounts());
        }
        let Some((asset_value, loan_balance, units)) = sums else {
            property_rows.push(PortfolioFilterRow {
                account_id: p.account_id.0.to_string(),
                name: p.name.as_str().to_string(),
                ownership_share: decimal_to_f64(&p.ownership_share.as_decimal()),
                value: Some(0.0),
                hidden: is_hidden,
            });
            continue;
        };
        let asset = assets.get(&p.asset_id.0);
        let value = asset_value + loan_balance;
        holdings.push(HoldingItem {
            asset_name: p.name.as_str().to_string(),
            ticker: asset
                .map(|a| a.asset.ticker.as_str().to_string())
                .unwrap_or_default(),
            units,
            value,
            asset_type_id: asset.map(|a| a.asset.asset_type.0).unwrap_or(0),
            asset_id: p.asset_id.0,
            property: Some(HoldingProperty {
                property_id: p.property_id.0.to_string(),
                kind: match p.kind {
                    PropertyKindViewModel::RealEstate => PropertyKind::RealEstate,
                    PropertyKindViewModel::Vehicle => PropertyKind::Vehicle,
                },
                asset_value,
                loan_balance,
            }),
            hidden_value: 0.0,
            hidden: is_hidden,
        });
        property_rows.push(PortfolioFilterRow {
            account_id: p.account_id.0.to_string(),
            name: p.name.as_str().to_string(),
            ownership_share: decimal_to_f64(&p.ownership_share.as_decimal()),
            value: property_accounts()
                .all(|id| !unvalued_accounts.contains(&id))
                .then_some(value),
            hidden: is_hidden,
        });
    }
    holdings.sort_by(|a, b| {
        a.hidden
            .cmp(&b.hidden)
            .then(b.value.total_cmp(&a.value))
            .then_with(|| a.asset_name.cmp(&b.asset_name))
            .then(a.asset_id.cmp(&b.asset_id))
    });

    let (mut liabilities, mut liability_rows): (Vec<LiabilityItem>, Vec<PortfolioFilterRow>) =
        liability_sums
            .into_iter()
            .map(|(account_id, value)| {
                let id = account_id.to_string();
                let name = account_name(&account_id);
                let is_hidden = hidden.contains(&account_id);
                let row = PortfolioFilterRow {
                    account_id: id.clone(),
                    name: name.clone(),
                    ownership_share: ownership_share(&id),
                    value: known(&account_id, value),
                    hidden: is_hidden,
                };
                let item = LiabilityItem {
                    account_id: id,
                    account_name: name,
                    account_type_id: accounts
                        .get(&account_id)
                        .map(|a| a.account.account_type.0)
                        .unwrap_or(0),
                    value,
                    hidden: is_hidden,
                };
                (item, row)
            })
            .unzip();
    liabilities.sort_by(|a, b| {
        a.hidden
            .cmp(&b.hidden)
            .then(a.value.total_cmp(&b.value))
            .then_with(|| a.account_name.cmp(&b.account_name))
            .then_with(|| a.account_id.cmp(&b.account_id))
    });

    let mut account_rows: Vec<PortfolioFilterRow> = account_sums
        .into_iter()
        .map(|(account_id, value)| {
            let id = account_id.to_string();
            PortfolioFilterRow {
                ownership_share: ownership_share(&id),
                account_id: id,
                name: account_name(&account_id),
                value: known(&account_id, value),
                hidden: hidden.contains(&account_id),
            }
        })
        .collect();
    for account in &account_list {
        let Ok(account_id) = Uuid::parse_str(&account.id) else {
            continue;
        };
        let rows = if property_of_account.contains_key(&account_id) {
            continue;
        } else if is_liability_account_type(account.account_type_id) {
            &mut liability_rows
        } else {
            &mut account_rows
        };
        if rows.iter().any(|row| row.account_id == account.id) {
            continue;
        }
        let is_hidden = hidden.contains(&account_id);
        if is_hidden {
            excluded_account_ids.push(account_id);
        }
        rows.push(PortfolioFilterRow {
            account_id: account.id.clone(),
            name: account.name.clone(),
            ownership_share: account.ownership_share,
            value: Some(0.0),
            hidden: is_hidden,
        });
    }
    let by_name = |a: &PortfolioFilterRow, b: &PortfolioFilterRow| {
        a.name
            .cmp(&b.name)
            .then_with(|| a.account_id.cmp(&b.account_id))
    };
    let row_value = |row: &PortfolioFilterRow| row.value.unwrap_or(0.0);
    account_rows.sort_by(|a, b| {
        row_value(b)
            .total_cmp(&row_value(a))
            .then_with(|| by_name(a, b))
    });
    property_rows.sort_by(|a, b| {
        row_value(b)
            .total_cmp(&row_value(a))
            .then_with(|| by_name(a, b))
    });
    liability_rows.sort_by(|a, b| {
        row_value(a)
            .total_cmp(&row_value(b))
            .then_with(|| by_name(a, b))
    });

    let filter_groups = [
        (PortfolioFilterGroupKind::Accounts, account_rows),
        (PortfolioFilterGroupKind::Properties, property_rows),
        (PortfolioFilterGroupKind::Liabilities, liability_rows),
    ]
    .into_iter()
    .filter(|(_, rows)| !rows.is_empty())
    .map(|(kind, rows)| PortfolioFilterGroup { kind, rows })
    .collect();

    // The ids end up in cached history URLs, so their order must not depend on map iteration.
    excluded_account_ids.sort();

    Ok(PortfolioHoldings {
        holdings,
        liabilities,
        filter_groups,
        excluded_account_ids,
    })
}

pub struct CurrencyHoldings {
    pub name: String,
    pub ticker: String,
    pub units: f64,
    pub value: Option<f64>,
    pub accounts: Vec<CurrencyAccount>,
}

/// Skips property accounts so the total matches the currency's Portfolio row, where their cash
/// is part of the property's equity.
pub fn extract_currency_holdings(
    holdings_body: &str,
    properties_body: Option<&str>,
    asset_id: i32,
) -> Result<CurrencyHoldings, String> {
    let resp: GetHoldingsResponseViewModel =
        serde_json::from_str(holdings_body).map_err(|e| e.to_string())?;
    let property_accounts: Vec<Uuid> = properties_body
        .and_then(|body| serde_json::from_str::<GetPropertiesResponseViewModel>(body).ok())
        .map(|r| r.properties.into_iter().map(|p| p.account_id.0).collect())
        .unwrap_or_default();
    let asset = resp
        .lookup_tables
        .assets
        .iter()
        .find(|a| a.asset_id.0 == asset_id);
    let accounts: HashMap<Uuid, _> = resp
        .lookup_tables
        .accounts
        .iter()
        .map(|a| (a.account_id.0, a))
        .collect();

    let mut units = 0.0;
    let mut value = Some(0.0);
    let mut holding_accounts = Vec::new();
    for row in resp.holdings.iter().filter(|r| r.asset_id.0 == asset_id) {
        let Some(account) = accounts.get(&row.account_id.0) else {
            continue;
        };
        let account_type_id = account.account.account_type.0;
        if is_liability_account_type(account_type_id)
            || property_accounts.contains(&row.account_id.0)
            || row.units.is_zero()
        {
            continue;
        }
        let row_units = decimal_to_f64(&row.units);
        units += row_units;
        value = value
            .zip(row.value.as_ref())
            .map(|(sum, v)| sum + decimal_to_f64(v));
        holding_accounts.push(CurrencyAccount {
            account_id: row.account_id.0.to_string(),
            account_name: account.account.name.as_str().to_string(),
            account_type_id,
            units: row_units,
        });
    }
    holding_accounts.sort_by(|a, b| b.units.total_cmp(&a.units));

    Ok(CurrencyHoldings {
        name: asset
            .map(|a| a.asset.name.as_str().to_string())
            .unwrap_or_default(),
        ticker: asset
            .map(|a| a.asset.ticker.as_str().to_string())
            .unwrap_or_default(),
        units,
        value,
        accounts: holding_accounts,
    })
}

/// Whole-account balances, including assets the account no longer holds any of.
pub fn account_holdings_path(user_id: &str) -> String {
    format!(
        "/api/users/{user_id}/portfolio/holdings?apply_ownership_share=false&include_zero_balances=true"
    )
}

pub fn extract_account_currency_balances(
    holdings_body: &str,
    account_id: &str,
) -> Result<Vec<AccountCurrencyBalance>, String> {
    let resp: GetHoldingsResponseViewModel =
        serde_json::from_str(holdings_body).map_err(|e| e.to_string())?;
    let mut balances: Vec<AccountCurrencyBalance> = resp
        .holdings
        .iter()
        .filter(|row| row.account_id.0.to_string() == account_id)
        .filter_map(|row| {
            let asset = resp
                .lookup_tables
                .assets
                .iter()
                .find(|a| a.asset_id.0 == row.asset_id.0)?;
            (asset.asset.asset_type.0 == CURRENCIES).then(|| AccountCurrencyBalance {
                asset_id: row.asset_id.0,
                ticker: asset.asset.ticker.as_str().to_string(),
                name: asset.asset.name.as_str().to_string(),
                units: decimal_to_f64(&row.units),
                value: row.value.as_ref().map(decimal_to_f64),
            })
        })
        .collect();
    balances.sort_by(|a, b| {
        b.value
            .unwrap_or(0.0)
            .total_cmp(&a.value.unwrap_or(0.0))
            .then_with(|| a.ticker.cmp(&b.ticker))
    });
    Ok(balances)
}

pub fn extract_account_currency_holdings(
    holdings_body: &str,
    account_id: &str,
    asset_id: i32,
) -> Result<CurrencyHoldings, String> {
    let resp: GetHoldingsResponseViewModel =
        serde_json::from_str(holdings_body).map_err(|e| e.to_string())?;
    let asset = resp
        .lookup_tables
        .assets
        .iter()
        .find(|a| a.asset_id.0 == asset_id);
    let account = resp
        .lookup_tables
        .accounts
        .iter()
        .find(|a| a.account_id.0.to_string() == account_id);
    let row = resp
        .holdings
        .iter()
        .find(|r| r.asset_id.0 == asset_id && r.account_id.0.to_string() == account_id);
    let units = row.map(|r| decimal_to_f64(&r.units)).unwrap_or(0.0);

    Ok(CurrencyHoldings {
        name: asset
            .map(|a| a.asset.name.as_str().to_string())
            .unwrap_or_default(),
        ticker: asset
            .map(|a| a.asset.ticker.as_str().to_string())
            .unwrap_or_default(),
        units,
        value: row.and_then(|r| r.value.as_ref().map(decimal_to_f64)),
        accounts: account
            .map(|a| CurrencyAccount {
                account_id: account_id.to_string(),
                account_name: a.account.name.as_str().to_string(),
                account_type_id: a.account.account_type.0,
                units,
            })
            .into_iter()
            .collect(),
    })
}

fn decimal_to_f64(value: &rust_decimal::Decimal) -> f64 {
    value.to_string().parse().unwrap_or(0.0)
}

pub fn extract_account_balances(body: &str) -> Result<HashMap<String, f64>, String> {
    let resp: GetHoldingsResponseViewModel =
        serde_json::from_str(body).map_err(|e| e.to_string())?;

    let mut balances: HashMap<String, f64> = HashMap::new();
    for row in &resp.holdings {
        let value: f64 = row
            .value
            .as_ref()
            .map(|v| v.to_string().parse().unwrap_or(0.0))
            .unwrap_or(0.0);
        *balances.entry(row.account_id.0.to_string()).or_insert(0.0) += value;
    }

    Ok(balances)
}

#[cfg(test)]
mod tests {
    use super::*;

    const HOLDINGS_JSON: &str = r#"{
        "holdings": [
            { "account_id": "00000000-0000-0000-0000-000000000001", "asset_id": 42, "units": "100", "value": "87.0" },
            { "account_id": "00000000-0000-0000-0000-000000000001", "asset_id": 45, "units": "10", "value": "10.0" },
            { "account_id": "00000000-0000-0000-0000-000000000002", "asset_id": 45, "units": "-50", "value": "-50.0" },
            { "account_id": "00000000-0000-0000-0000-000000000003", "asset_id": 99, "units": "5", "value": null }
        ],
        "lookup_tables": { "accounts": [], "assets": [] }
    }"#;

    #[test]
    fn debt_leaves_currency_rows_and_folds_into_its_property_or_a_liability_row() {
        let holdings = r#"{
            "holdings": [
                { "account_id": "00000000-0000-0000-0000-00000000000a", "asset_id": 45, "units": "1000", "value": "1000" },
                { "account_id": "00000000-0000-0000-0000-00000000000b", "asset_id": 45, "units": "-150000", "value": "-150000" },
                { "account_id": "00000000-0000-0000-0000-00000000000c", "asset_id": 45, "units": "-300", "value": "-300" },
                { "account_id": "00000000-0000-0000-0000-00000000000d", "asset_id": 7, "units": "1", "value": "200000" },
                { "account_id": "00000000-0000-0000-0000-00000000000d", "asset_id": 45, "units": "50", "value": "50" }
            ],
            "lookup_tables": {
                "accounts": [
                    { "account_id": "00000000-0000-0000-0000-00000000000a", "name": "Current", "account_type": 1 },
                    { "account_id": "00000000-0000-0000-0000-00000000000b", "name": "Mortgage", "account_type": 7 },
                    { "account_id": "00000000-0000-0000-0000-00000000000c", "name": "Card", "account_type": 4 },
                    { "account_id": "00000000-0000-0000-0000-00000000000d", "name": "House", "account_type": 9 }
                ],
                "assets": []
            }
        }"#;
        let properties = r#"{"properties":[{"property_id":"00000000-0000-0000-0000-0000000000aa","kind":"real_estate","name":"House","account_id":"00000000-0000-0000-0000-00000000000d","asset_id":7,"currency_asset_id":45,"ownership_share":1,"loan_account_ids":["00000000-0000-0000-0000-00000000000b"]}]}"#;

        let folded = extract_holdings(holdings, Some(properties), None, &HashSet::new()).unwrap();

        let rows: Vec<(i32, f64)> = folded
            .holdings
            .iter()
            .map(|h| (h.asset_id, h.value))
            .collect();
        assert_eq!(rows, vec![(7, 50050.0), (45, 1000.0)]);
        let property = folded.holdings[0].property.as_ref().unwrap();
        assert_eq!(
            (property.asset_value, property.loan_balance),
            (200050.0, -150000.0)
        );
        assert_eq!(folded.liabilities.len(), 1);
        assert_eq!(folded.liabilities[0].account_name, "Card");
        assert_eq!(folded.liabilities[0].value, -300.0);

        let unlinked = extract_holdings(holdings, None, None, &HashSet::new()).unwrap();
        let gbp = unlinked.holdings.iter().find(|h| h.asset_id == 45).unwrap();
        assert_eq!(gbp.value, 1050.0);
        assert_eq!(unlinked.liabilities.len(), 2);
    }

    #[test]
    fn hidden_accounts_split_shared_assets_and_hide_a_property_with_its_loans() {
        let holdings = r#"{
            "holdings": [
                { "account_id": "00000000-0000-0000-0000-00000000000a", "asset_id": 45, "units": "1000", "value": "1000" },
                { "account_id": "00000000-0000-0000-0000-00000000000e", "asset_id": 45, "units": "500", "value": "500" },
                { "account_id": "00000000-0000-0000-0000-00000000000e", "asset_id": 9, "units": "2", "value": "300" },
                { "account_id": "00000000-0000-0000-0000-00000000000b", "asset_id": 45, "units": "-150000", "value": "-150000" },
                { "account_id": "00000000-0000-0000-0000-00000000000d", "asset_id": 7, "units": "1", "value": "200000" }
            ],
            "lookup_tables": {
                "accounts": [
                    { "account_id": "00000000-0000-0000-0000-00000000000a", "name": "Current", "account_type": 1 },
                    { "account_id": "00000000-0000-0000-0000-00000000000e", "name": "Savings", "account_type": 1 },
                    { "account_id": "00000000-0000-0000-0000-00000000000b", "name": "Mortgage", "account_type": 7 },
                    { "account_id": "00000000-0000-0000-0000-00000000000d", "name": "House", "account_type": 9 }
                ],
                "assets": []
            }
        }"#;
        let properties = r#"{"properties":[{"property_id":"00000000-0000-0000-0000-0000000000aa","kind":"real_estate","name":"House","account_id":"00000000-0000-0000-0000-00000000000d","asset_id":7,"currency_asset_id":45,"ownership_share":1,"loan_account_ids":["00000000-0000-0000-0000-00000000000b"]}]}"#;
        let savings = Uuid::parse_str("00000000-0000-0000-0000-00000000000e").unwrap();
        let house = Uuid::parse_str("00000000-0000-0000-0000-00000000000d").unwrap();
        let mortgage = Uuid::parse_str("00000000-0000-0000-0000-00000000000b").unwrap();
        let hidden = HashSet::from([savings, house]);

        let split = extract_holdings(holdings, Some(properties), None, &hidden).unwrap();

        let rows: Vec<(i32, f64, f64, bool)> = split
            .holdings
            .iter()
            .map(|h| (h.asset_id, h.value, h.hidden_value, h.hidden))
            .collect();
        assert_eq!(
            rows,
            vec![
                (45, 1000.0, 500.0, false),
                (7, 50000.0, 0.0, true),
                (9, 300.0, 0.0, true),
            ]
        );
        let mut excluded = vec![savings, house, mortgage];
        excluded.sort();
        assert_eq!(split.excluded_account_ids, excluded);

        let emptied = Uuid::parse_str("00000000-0000-0000-0000-00000000000f").unwrap();
        let stale = extract_holdings(
            holdings,
            Some(properties),
            None,
            &HashSet::from([mortgage, emptied]),
        )
        .unwrap();
        assert!(stale.excluded_account_ids.is_empty());
        assert!(stale.holdings.iter().all(|h| !h.hidden));
        assert_eq!(stale.holdings[0].value, 50000.0);
    }

    #[test]
    fn account_balances_sum_value_per_account_and_treat_null_as_zero() {
        let balances = extract_account_balances(HOLDINGS_JSON).unwrap();
        assert!((balances["00000000-0000-0000-0000-000000000001"] - 97.0).abs() < 1e-9);
        assert!((balances["00000000-0000-0000-0000-000000000002"] - (-50.0)).abs() < 1e-9);
        assert!((balances["00000000-0000-0000-0000-000000000003"]).abs() < 1e-9);
    }
}
