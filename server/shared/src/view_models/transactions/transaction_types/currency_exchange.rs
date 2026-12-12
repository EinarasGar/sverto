#[cfg(feature = "backend")]
use business::dtos::{
    entry_dto::EntryDto,
    transaction_dto::{CurrencyExchangeMetadataDto, TransactionDto, TransactionTypeDto},
};
use macros::type_tag;
use serde::{Deserialize, Serialize};

use crate::view_models::transactions::base_models::{
    account_asset_entry::{
        AccountAssetEntryViewModel, IdentifiableAccountAssetEntryViewModel,
        RequiredIdentifiableAccountAssetEntryViewModel,
    },
    transaction_base::{
        IdentifiableTransactionBaseWithIdentifiableEntries,
        RequiredIdentifiableTransactionBaseWithIdentifiableEntries, TransactionBaseWithEntries,
        TransactionBaseWithIdentifiableEntries,
    },
};

pub type CurrencyExchangeInputViewModel = CurrencyExchangeViewModel;
#[allow(dead_code)]
pub type CurrencyExchangeViewModel =
    CurrencyExchange<TransactionBaseWithEntries, AccountAssetEntryViewModel>;
#[allow(dead_code)]
pub type CurrencyExchangeWithIdentifiableEntriesViewModel = CurrencyExchange<
    TransactionBaseWithIdentifiableEntries,
    IdentifiableAccountAssetEntryViewModel,
>;
#[allow(dead_code)]
pub type RequiredCurrencyExchangeWithIdentifiableEntriesViewModel = CurrencyExchange<
    TransactionBaseWithIdentifiableEntries,
    RequiredIdentifiableAccountAssetEntryViewModel,
>;
#[allow(dead_code)]
pub type IdentifiableCurrencyExchangeWithIdentifiableEntriesViewModel = CurrencyExchange<
    IdentifiableTransactionBaseWithIdentifiableEntries,
    IdentifiableAccountAssetEntryViewModel,
>;
#[allow(dead_code)]
pub type RequiredIdentifiableCurrencyExchangeWithIdentifiableEntriesViewModel = CurrencyExchange<
    RequiredIdentifiableTransactionBaseWithIdentifiableEntries,
    RequiredIdentifiableAccountAssetEntryViewModel,
>;

#[type_tag(value = "currency_exchange")]
#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CurrencyExchange<B, E> {
    #[serde(flatten)]
    pub base: B,

    /// The currency given up, as a negative amount.
    pub outgoing_entry: E,

    /// The currency received, as a positive amount.
    pub incoming_entry: E,
}

#[cfg(feature = "backend")]
impl<E: Into<EntryDto>> From<CurrencyExchange<TransactionBaseWithEntries, E>> for TransactionDto {
    fn from(value: CurrencyExchange<TransactionBaseWithEntries, E>) -> Self {
        TransactionDto {
            transaction_id: None,
            date: value.base.date,
            visibility: business::dtos::transaction_dto::TransactionVisibilityDto::Default,
            fee_entries: match value.base.fees {
                Some(f) => f.into_iter().map(|x| x.into()).collect(),
                None => [].into(),
            },
            transaction_type: TransactionTypeDto::CurrencyExchange(CurrencyExchangeMetadataDto {
                outgoing_entry: value.outgoing_entry.into(),
                incoming_entry: value.incoming_entry.into(),
            }),
        }
    }
}

#[cfg(feature = "backend")]
impl<B, E> From<TransactionDto> for CurrencyExchange<B, E>
where
    E: From<EntryDto>,
    B: From<TransactionDto>,
{
    fn from(value: TransactionDto) -> Self {
        if let TransactionTypeDto::CurrencyExchange(r) = value.clone().transaction_type {
            CurrencyExchange {
                r#type: Default::default(),
                outgoing_entry: r.outgoing_entry.into(),
                incoming_entry: r.incoming_entry.into(),
                base: value.into(),
            }
        } else {
            panic!("Can not convert TransactionDto into CurrencyExchange as the type is not CurrencyExchange")
        }
    }
}
