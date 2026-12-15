use connectors::models::{ProviderCashKind, ProviderInstrument, ProviderTransaction};
use uuid::Uuid;

use crate::dtos::entry_dto::EntryDto;
use crate::dtos::transaction_dto::{
    AccountFeesMetadataDto, AssetPurchaseMetadataDto, AssetSaleMetadataDto,
    CashDividendMetadataDto, CashTransferInMetadataDto, CashTransferOutMetadataDto,
    InterestMetadataDto, RegularTransactionMetadataDto, TransactionDto, TransactionTypeDto,
    TransactionVisibilityDto,
};
use crate::dtos::validation_error_dto::BusinessValidationErrorDto;
use crate::entities::connectors::bank_ingestion::BankRow;
use crate::entities::transactions::metadata::ConnectorLinkMeta;
use crate::entities::transactions::transaction::Transaction;
use crate::entities::transactions::transaction_types::create_transaction_from_dto;

pub(crate) const IMPORT_CATEGORY_ID: i32 = 76;

pub(crate) enum TransactionImportOutcome {
    Ready(Transaction),
    Unresolvable(&'static str),
}

#[derive(Clone)]
pub(crate) struct ProviderTransactionImport {
    transaction: ProviderTransaction,
    account_id: Uuid,
    visibility: TransactionVisibilityDto,
    binding_id: Uuid,
    category_id: Option<i32>,
}

impl ProviderTransactionImport {
    pub fn new(
        transaction: ProviderTransaction,
        account_id: Uuid,
        visibility: TransactionVisibilityDto,
        binding_id: Uuid,
        category_id: Option<i32>,
    ) -> Self {
        Self {
            transaction,
            account_id,
            visibility,
            binding_id,
            category_id,
        }
    }

    pub fn external_id(&self) -> &str {
        &self.transaction.external_id
    }

    pub fn external_hash(&self) -> String {
        self.transaction.external_hash()
    }

    pub fn currency(&self) -> &str {
        &self.transaction.currency
    }

    pub fn instrument(&self) -> Option<&ProviderInstrument> {
        self.transaction.instrument.as_ref()
    }

    pub fn bank_row(&self, cash_asset_id: i32) -> Option<BankRow> {
        let tx = &self.transaction;
        if tx.asset_identifier.is_some() || tx.quantity.is_some() {
            return None;
        }
        Some(BankRow {
            binding_id: self.binding_id,
            external_id: tx.external_id.clone(),
            external_hash: tx.external_hash(),
            account_id: self.account_id,
            asset_id: cash_asset_id,
            quantity: tx.amount,
            date_transacted: tx.date,
            description: tx.description.clone(),
            counterparty_iban: tx.counterparty_iban.clone(),
            category_id: self.category_id,
        })
    }

    pub fn try_into_transaction(
        &self,
        user_id: Uuid,
        cash_asset_id: Option<i32>,
        instrument_asset_id: Option<i32>,
    ) -> anyhow::Result<TransactionImportOutcome> {
        match self.build_dto(cash_asset_id, instrument_asset_id) {
            Ok(dto) => {
                let mut entity = match create_transaction_from_dto(dto, user_id) {
                    Ok(entity) => entity,
                    Err(error) if error.is::<BusinessValidationErrorDto>() => {
                        return Ok(TransactionImportOutcome::Unresolvable(
                            "fails ledger validation",
                        ));
                    }
                    Err(error) => return Err(error),
                };
                entity.set_connector_link(Some(ConnectorLinkMeta {
                    binding_id: self.binding_id,
                    external_id: self.transaction.external_id.clone(),
                    external_hash: self.external_hash(),
                }));
                Ok(TransactionImportOutcome::Ready(entity))
            }
            Err(reason) => Ok(TransactionImportOutcome::Unresolvable(reason)),
        }
    }

    fn build_dto(
        &self,
        cash_asset_id: Option<i32>,
        instrument_asset_id: Option<i32>,
    ) -> Result<TransactionDto, &'static str> {
        let tx = &self.transaction;
        let Some(cash_asset_id) = cash_asset_id else {
            return Err("currency has no matching asset");
        };

        let transaction_type = match (tx.quantity, tx.asset_identifier.as_deref()) {
            (Some(quantity), Some(_)) => {
                let Some(instrument_asset_id) = instrument_asset_id else {
                    return Err("instrument has no matching asset");
                };
                if quantity.is_zero() {
                    return Err("zero-quantity trade");
                }
                if quantity.is_sign_positive() {
                    TransactionTypeDto::AssetPurchase(AssetPurchaseMetadataDto {
                        purchase: EntryDto::new(instrument_asset_id, self.account_id, quantity),
                        sale: EntryDto::new(cash_asset_id, self.account_id, tx.amount),
                    })
                } else {
                    TransactionTypeDto::AssetSale(AssetSaleMetadataDto {
                        sale: EntryDto::new(instrument_asset_id, self.account_id, quantity),
                        proceeds: EntryDto::new(cash_asset_id, self.account_id, tx.amount),
                    })
                }
            }
            (None, Some(_)) => {
                let Some(instrument_asset_id) = instrument_asset_id else {
                    return Err("dividend origin has no matching asset");
                };
                TransactionTypeDto::CashDividend(CashDividendMetadataDto {
                    entry: EntryDto::new(cash_asset_id, self.account_id, tx.amount),
                    origin_asset_id: instrument_asset_id,
                })
            }
            (Some(_), None) => return Err("quantity without instrument identifier"),
            (None, None) => {
                let entry = EntryDto::new(cash_asset_id, self.account_id, tx.amount);
                match tx.cash_kind {
                    ProviderCashKind::Transfer if tx.amount.is_sign_negative() => {
                        TransactionTypeDto::CashTransferOut(CashTransferOutMetadataDto {
                            entry,
                            counterparty: None,
                        })
                    }
                    ProviderCashKind::Transfer => {
                        TransactionTypeDto::CashTransferIn(CashTransferInMetadataDto {
                            entry,
                            counterparty: None,
                        })
                    }
                    ProviderCashKind::Interest => {
                        TransactionTypeDto::Interest(InterestMetadataDto { entry })
                    }
                    ProviderCashKind::Fee if tx.amount.is_sign_negative() => {
                        TransactionTypeDto::AccountFees(AccountFeesMetadataDto { entry })
                    }
                    ProviderCashKind::Fee | ProviderCashKind::Other => {
                        TransactionTypeDto::Regular(RegularTransactionMetadataDto {
                            description: Some(tx.description.trim().to_string())
                                .filter(|description| !description.is_empty()),
                            entry,
                            category_id: self.category_id.unwrap_or(IMPORT_CATEGORY_ID),
                        })
                    }
                }
            }
        };

        Ok(TransactionDto {
            transaction_id: None,
            date: tx.date,
            visibility: self.visibility,
            fee_entries: vec![],
            transaction_type,
        })
    }
}

#[cfg(test)]
mod tests {
    use rust_decimal_macros::dec;
    use time::macros::datetime;

    use super::*;
    use crate::test_support::load_dynamic_enums;

    #[test]
    fn a_row_that_fails_ledger_validation_is_unresolvable() {
        load_dynamic_enums();
        let import = ProviderTransactionImport::new(
            ProviderTransaction {
                external_id: "tx-1".to_string(),
                amount: dec!(0),
                currency: "GBP".to_string(),
                date: datetime!(2026-01-02 0:00 UTC),
                description: "Zero".to_string(),
                asset_identifier: None,
                quantity: None,
                counterparty_iban: None,
                counterparty_name: None,
                instrument: None,
                cash_kind: ProviderCashKind::Other,
            },
            Uuid::nil(),
            TransactionVisibilityDto::Default,
            Uuid::nil(),
            None,
        );

        let outcome = import
            .try_into_transaction(Uuid::nil(), Some(1), None)
            .expect("a validation failure is not an error");

        assert!(matches!(
            outcome,
            TransactionImportOutcome::Unresolvable("fails ledger validation")
        ));
    }
}
