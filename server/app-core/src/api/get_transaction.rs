use shared::view_models::transactions::{
    base_models::{
        account_asset_entry::RequiredIdentifiableAccountAssetEntryViewModel,
        counterparty::Counterparty, metadata_lookup::MetadataLookupTables,
        transaction_base::TransactionBaseWithIdentifiableEntries,
        transaction_fee::TransactionFeeType as FeeTypeViewModel,
    },
    get_individual_transaction::GetIndividualTransactionViewModel,
    transaction_types::RequiredTransactionWithIdentifiableEntries as TxEnum,
    value_types::Amount,
};

use crate::{
    api::transactions::{find_account, find_asset_display, find_category},
    models::{EditableTransaction, TransactionFee, TransactionFeeType},
};

type Entry = RequiredIdentifiableAccountAssetEntryViewModel;
type Base = TransactionBaseWithIdentifiableEntries;

pub fn extract_editable_transaction(body: &str) -> Result<EditableTransaction, String> {
    let response: GetIndividualTransactionViewModel =
        serde_json::from_str(body).map_err(|e| e.to_string())?;
    to_editable_transaction(&response.transaction, &response.lookup_tables)
}

pub(crate) fn to_editable_transaction(
    tx: &TxEnum,
    tables: &MetadataLookupTables,
) -> Result<EditableTransaction, String> {
    match tx {
        TxEnum::RegularTransaction(t) => Ok(EditableTransaction {
            type_key: "regular".into(),
            date: t.base.date.unix_timestamp(),
            description: t
                .description
                .as_ref()
                .map(|value| value.as_str().to_string())
                .unwrap_or_default(),
            counterparty: String::new(),
            category_id: Some(t.category_id.0),
            category_name: find_category(tables, t.category_id.0).unwrap_or_default(),
            origin_asset_id: None,
            origin_asset_display: String::new(),
            primary_entry_id: Some(t.entry.entry_id.0),
            primary_account_id: t.entry.entry.account_id.0.to_string(),
            primary_account_name: find_account(tables, &t.entry.entry.account_id.0.to_string())
                .unwrap_or_default(),
            primary_asset_id: t.entry.entry.asset_id.0,
            primary_asset_display: find_asset_display(tables, t.entry.entry.asset_id.0)
                .unwrap_or_default(),
            primary_amount: entry_amount(&t.entry),
            secondary_entry_id: None,
            secondary_account_id: None,
            secondary_account_name: None,
            secondary_asset_id: None,
            secondary_asset_display: None,
            secondary_amount: None,
            fees: fees(&t.base),
        }),
        TxEnum::AccountFees(t) => single_entry_transaction(
            "account_fees",
            String::new(),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::Interest(t) => single_entry_transaction(
            "interest",
            String::new(),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::CashTransferIn(t) => single_entry_transaction(
            "cash_transfer_in",
            counterparty_name(&t.counterparty),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::CashTransferOut(t) => single_entry_transaction(
            "cash_transfer_out",
            counterparty_name(&t.counterparty),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::AssetTransferIn(t) => single_entry_transaction(
            "asset_transfer_in",
            counterparty_name(&t.counterparty),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::AssetTransferOut(t) => single_entry_transaction(
            "asset_transfer_out",
            counterparty_name(&t.counterparty),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::CashDividend(t) => single_entry_transaction(
            "cash_dividend",
            String::new(),
            &t.base,
            Some(t.origin_asset_id.0),
            Some(
                find_asset_display(tables, t.origin_asset_id.0)
                    .ok_or_else(|| format!("missing origin asset {}", t.origin_asset_id.0))?,
            ),
            &t.entry,
            tables,
        ),
        TxEnum::AssetDividend(t) => single_entry_transaction(
            "asset_dividend",
            String::new(),
            &t.base,
            None,
            None,
            &t.entry,
            tables,
        ),
        TxEnum::AssetPurchase(t) => dual_entry_transaction(
            "asset_purchase",
            &t.base,
            &t.purchase_change,
            &t.cash_outgoings_change,
            tables,
        ),
        TxEnum::AssetSale(t) => dual_entry_transaction(
            "asset_sale",
            &t.base,
            &t.sale_entry,
            &t.proceeds_entry,
            tables,
        ),
        TxEnum::AssetTrade(t) => dual_entry_transaction(
            "asset_trade",
            &t.base,
            &t.outgoing_entry,
            &t.incoming_entry,
            tables,
        ),
        TxEnum::CurrencyExchange(t) => dual_entry_transaction(
            "currency_exchange",
            &t.base,
            &t.outgoing_entry,
            &t.incoming_entry,
            tables,
        ),
        TxEnum::AssetBalanceTransfer(t) => dual_entry_transaction(
            "asset_balance_transfer",
            &t.base,
            &t.outgoing_change,
            &t.incoming_change,
            tables,
        ),
        TxEnum::CashBalanceTransfer(t) => dual_entry_transaction(
            "cash_balance_transfer",
            &t.base,
            &t.outgoing_change,
            &t.incoming_change,
            tables,
        ),
    }
}

fn counterparty_name(counterparty: &Option<Counterparty>) -> String {
    counterparty
        .as_ref()
        .map(|name| name.as_str().to_string())
        .unwrap_or_default()
}

fn single_entry_transaction(
    type_key: &str,
    counterparty: String,
    base: &Base,
    origin_asset_id: Option<i32>,
    origin_asset_display: Option<String>,
    entry: &Entry,
    tables: &MetadataLookupTables,
) -> Result<EditableTransaction, String> {
    let primary_account_id = entry.entry.account_id.0.to_string();
    let primary_asset_id = entry.entry.asset_id.0;

    Ok(EditableTransaction {
        type_key: type_key.into(),
        date: base.date.unix_timestamp(),
        description: String::new(),
        counterparty,
        category_id: None,
        category_name: String::new(),
        origin_asset_id,
        origin_asset_display: origin_asset_display.unwrap_or_default(),
        primary_entry_id: Some(entry.entry_id.0),
        primary_account_id: primary_account_id.clone(),
        primary_account_name: find_account(tables, &primary_account_id).unwrap_or_default(),
        primary_asset_id,
        primary_asset_display: find_asset_display(tables, primary_asset_id).unwrap_or_default(),
        primary_amount: entry_amount(entry),
        secondary_entry_id: None,
        secondary_account_id: None,
        secondary_account_name: None,
        secondary_asset_id: None,
        secondary_asset_display: None,
        secondary_amount: None,
        fees: fees(base),
    })
}

fn dual_entry_transaction(
    type_key: &str,
    base: &Base,
    primary: &Entry,
    secondary: &Entry,
    tables: &MetadataLookupTables,
) -> Result<EditableTransaction, String> {
    let primary_account_id = primary.entry.account_id.0.to_string();
    let secondary_account_id = secondary.entry.account_id.0.to_string();
    let primary_asset_id = primary.entry.asset_id.0;
    let secondary_asset_id = secondary.entry.asset_id.0;

    Ok(EditableTransaction {
        type_key: type_key.into(),
        date: base.date.unix_timestamp(),
        description: String::new(),
        counterparty: String::new(),
        category_id: None,
        category_name: String::new(),
        origin_asset_id: None,
        origin_asset_display: String::new(),
        primary_entry_id: Some(primary.entry_id.0),
        primary_account_id: primary_account_id.clone(),
        primary_account_name: find_account(tables, &primary_account_id).unwrap_or_default(),
        primary_asset_id,
        primary_asset_display: find_asset_display(tables, primary_asset_id).unwrap_or_default(),
        primary_amount: entry_amount(primary),
        secondary_entry_id: Some(secondary.entry_id.0),
        secondary_account_id: Some(secondary_account_id.clone()),
        secondary_account_name: find_account(tables, &secondary_account_id),
        secondary_asset_id: Some(secondary_asset_id),
        secondary_asset_display: find_asset_display(tables, secondary_asset_id),
        secondary_amount: Some(entry_amount(secondary)),
        fees: fees(base),
    })
}

fn fees(base: &Base) -> Vec<TransactionFee> {
    base.fees
        .iter()
        .flatten()
        .map(|fee| TransactionFee {
            entry_id: fee.entry.entry_id.0,
            account_id: fee.entry.entry.account_id.0.to_string(),
            asset_id: fee.entry.entry.asset_id.0,
            amount: amount(&fee.entry.entry.amount),
            fee_type: match fee.fee_type {
                FeeTypeViewModel::Transaction => TransactionFeeType::Transaction,
                FeeTypeViewModel::Exchange => TransactionFeeType::Exchange,
                FeeTypeViewModel::WithholdingTax => TransactionFeeType::WithholdingTax,
            },
        })
        .collect()
}

fn entry_amount(entry: &Entry) -> f64 {
    amount(&entry.entry.amount)
}

fn amount(amount: &Amount) -> f64 {
    amount.0.to_string().parse::<f64>().unwrap_or(0.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_editable_transaction_keeps_each_legs_sign_and_its_fees() {
        let body = r#"{
            "transaction": {
                "type": "cash_balance_transfer",
                "date": 1796300000,
                "fees": [{
                    "entry_id": 3,
                    "account_id": "11111111-1111-1111-1111-111111111101",
                    "asset_id": 45,
                    "amount": -1.5,
                    "fee_type": "transaction"
                }],
                "outgoing_change": {
                    "entry_id": 1,
                    "account_id": "11111111-1111-1111-1111-111111111101",
                    "asset_id": 45,
                    "amount": -80
                },
                "incoming_change": {
                    "entry_id": 2,
                    "account_id": "11111111-1111-1111-1111-111111111112",
                    "asset_id": 45,
                    "amount": 80
                }
            },
            "lookup_tables": { "accounts": [], "assets": [] }
        }"#;

        let editable = extract_editable_transaction(body).unwrap();

        assert_eq!(editable.primary_amount, -80.0);
        assert_eq!(editable.secondary_amount, Some(80.0));
        assert_eq!(editable.fees.len(), 1);
        assert_eq!(editable.fees[0].entry_id, Some(3));
        assert_eq!(editable.fees[0].amount, -1.5);
    }
}
