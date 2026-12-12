use anyhow::{Context, Result};
use dal::{
    enums::{
        transaction_type_categories::DatabaseTransactionTypeCategories,
        transaction_types::DatabaseTransactionTypes,
    },
    models::{
        transaction_models::AddTransactionModel, transaction_models::TransactionWithEntriesModel,
    },
};
use rust_decimal_macros::dec;
use uuid::Uuid;

use crate::{
    dtos::transaction_dto::{CurrencyExchangeMetadataDto, TransactionDto, TransactionTypeDto},
    dynamic_enums::{transaction_type_categories::TransactionTypeCategories, DynamicEnum},
    entities::{
        entries::entry::Entry,
        portfolio_overview::investment_transaction::currency_exchange::CurrencyExchange,
        transactions::{
            base_transaction::BaseTransaction,
            entry_rules,
            transaction::{Transaction, TransactionPortfolioAction},
        },
    },
};

use super::TransactionProcessor;

pub struct CurrencyExchangeTransaction {
    base: BaseTransaction,
}

impl TransactionProcessor for CurrencyExchangeTransaction {
    fn try_into_dto(&self) -> Result<TransactionDto> {
        let outgoing_entry = self.base.entry(|x| x.quantity < dec!(0))?;
        let incoming_entry = self.base.entry(|x| x.quantity > dec!(0))?;

        let metadata = TransactionTypeDto::CurrencyExchange(CurrencyExchangeMetadataDto {
            outgoing_entry: outgoing_entry.clone().into(),
            incoming_entry: incoming_entry.clone().into(),
        });

        self.base.try_into_dto(metadata)
    }

    fn get_add_transaction_model(&self) -> AddTransactionModel {
        self.base
            .get_add_transaction_model(DatabaseTransactionTypes::CurrencyExchange)
    }

    fn set_transaction_id(&mut self, transaction_id: Uuid) {
        self.base.set_transaction_id(transaction_id)
    }

    fn connector_link(
        &self,
    ) -> Option<&crate::entities::transactions::metadata::ConnectorLinkMeta> {
        self.base.connector_link()
    }

    fn set_connector_link(
        &mut self,
        link: Option<crate::entities::transactions::metadata::ConnectorLinkMeta>,
    ) {
        self.base.set_connector_link(link)
    }

    fn get_entries(&self) -> &Vec<Entry> {
        self.base.entries()
    }

    fn get_transaction_id(&self) -> Option<Uuid> {
        self.base.transaction_id()
    }

    fn get_user_id(&self) -> Uuid {
        self.base.user_id()
    }

    fn get_entries_mut(&mut self) -> &mut Vec<Entry> {
        self.base.entries_mut()
    }

    fn try_from_dto(dto: TransactionDto, user_id: Uuid) -> Result<Transaction> {
        let metadata = match dto.transaction_type {
            TransactionTypeDto::CurrencyExchange(metadata) => metadata,
            _ => panic!("Invalid transaction type"),
        };

        let outgoing = &metadata.outgoing_entry;
        let incoming = &metadata.incoming_entry;
        let [asset_a, asset_b] =
            entry_rules::different_assets(outgoing, "outgoing_entry", incoming, "incoming_entry");
        entry_rules::check([
            entry_rules::negative(outgoing, "outgoing_entry"),
            entry_rules::positive(incoming, "incoming_entry"),
            asset_a,
            asset_b,
        ])?;

        let mut base = BaseTransaction::new(
            user_id,
            dto.transaction_id,
            dto.date,
            dto.visibility,
            vec![],
        );
        base.add_fee_entries_from_dtos(dto.fee_entries)?;

        let outgoing_entry = Entry::from_dto(
            metadata.outgoing_entry,
            TransactionTypeCategories::try_into_dynamic_enum(
                DatabaseTransactionTypeCategories::CurrencyExchange,
            )
            .context("Failed to convert currency exchange category")?,
        );

        let incoming_entry = Entry::from_dto(
            metadata.incoming_entry,
            TransactionTypeCategories::try_into_dynamic_enum(
                DatabaseTransactionTypeCategories::CurrencyExchange,
            )
            .context("Failed to convert currency exchange category")?,
        );

        base.add_entries(vec![outgoing_entry, incoming_entry]);

        let ret = Box::new(CurrencyExchangeTransaction { base });
        Ok(ret)
    }

    fn from_transaction_with_entries_models(
        models: Vec<TransactionWithEntriesModel>,
    ) -> Transaction {
        Box::new(CurrencyExchangeTransaction {
            base: BaseTransaction::from_models(models),
        })
    }

    fn get_portfolio_action(&self) -> Result<TransactionPortfolioAction> {
        let outgoing_entry = self.base.entry(|x| x.quantity < dec!(0))?;
        let incoming_entry = self.base.entry(|x| x.quantity > dec!(0))?;

        Ok(TransactionPortfolioAction::Regular(Box::new(
            CurrencyExchange {
                outgoing_account_id: outgoing_entry.account_id,
                outgoing_asset_id: outgoing_entry.asset_id,
                outgoing_units: outgoing_entry.quantity.abs(),
                incoming_account_id: incoming_entry.account_id,
                incoming_asset_id: incoming_entry.asset_id,
                incoming_units: incoming_entry.quantity,
                fees: -self.base.fee_entries_total(),
                date: self.base.date(),
            },
        )))
    }
}
