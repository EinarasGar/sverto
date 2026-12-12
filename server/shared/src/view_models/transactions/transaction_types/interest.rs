#[cfg(feature = "backend")]
use business::dtos::{
    entry_dto::EntryDto,
    transaction_dto::{InterestMetadataDto, TransactionDto, TransactionTypeDto},
};
use macros::type_tag;
use serde::{Deserialize, Serialize};

use crate::view_models::transactions::base_models::{
    account_asset_entry::{
        AccountAssetEntryViewModel, IdentifiableAccountAssetEntryViewModel,
        NonZeroAccountAssetEntry, RequiredIdentifiableAccountAssetEntryViewModel,
    },
    transaction_base::{
        IdentifiableTransactionBaseWithIdentifiableEntries,
        RequiredIdentifiableTransactionBaseWithIdentifiableEntries, TransactionBaseWithEntries,
        TransactionBaseWithIdentifiableEntries,
    },
};

pub type InterestInputViewModel = Interest<TransactionBaseWithEntries, AccountAssetEntryViewModel>;
#[allow(dead_code)]
pub type InterestViewModel = Interest<TransactionBaseWithEntries, NonZeroAccountAssetEntry>;
#[allow(dead_code)]
pub type InterestWithIdentifiableEntriesViewModel =
    Interest<TransactionBaseWithIdentifiableEntries, IdentifiableAccountAssetEntryViewModel>;
#[allow(dead_code)]
pub type RequiredInterestWithIdentifiableEntriesViewModel = Interest<
    TransactionBaseWithIdentifiableEntries,
    RequiredIdentifiableAccountAssetEntryViewModel,
>;
#[allow(dead_code)]
pub type IdentifiableInterestWithIdentifiableEntriesViewModel = Interest<
    IdentifiableTransactionBaseWithIdentifiableEntries,
    IdentifiableAccountAssetEntryViewModel,
>;
#[allow(dead_code)]
pub type RequiredIdentifiableInterestWithIdentifiableEntriesViewModel = Interest<
    RequiredIdentifiableTransactionBaseWithIdentifiableEntries,
    RequiredIdentifiableAccountAssetEntryViewModel,
>;

#[type_tag(value = "interest")]
#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Interest<B, E> {
    #[serde(flatten)]
    pub base: B,

    /// Interest earned when positive, interest charged when negative
    pub entry: E,
}

#[cfg(feature = "backend")]
impl<E: Into<EntryDto>> From<Interest<TransactionBaseWithEntries, E>> for TransactionDto {
    fn from(value: Interest<TransactionBaseWithEntries, E>) -> Self {
        TransactionDto {
            transaction_id: None,
            date: value.base.date,
            visibility: business::dtos::transaction_dto::TransactionVisibilityDto::Default,
            fee_entries: match value.base.fees {
                Some(f) => f.into_iter().map(|x| x.into()).collect(),
                None => [].into(),
            },
            transaction_type: TransactionTypeDto::Interest(InterestMetadataDto {
                entry: value.entry.into(),
            }),
        }
    }
}

#[cfg(feature = "backend")]
impl<B, E> From<TransactionDto> for Interest<B, E>
where
    E: From<EntryDto>,
    B: From<TransactionDto>,
{
    fn from(value: TransactionDto) -> Self {
        if let TransactionTypeDto::Interest(r) = value.clone().transaction_type {
            Interest {
                r#type: Default::default(),
                entry: r.entry.into(),
                base: value.into(),
            }
        } else {
            panic!("Can not convert TransactionDto into Interest as the type is not Interest")
        }
    }
}
