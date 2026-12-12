use rust_decimal::Decimal;
use uuid::Uuid;

use crate::dtos::{
    entry_dto::EntryDto,
    transaction_dto::{
        AccountFeesMetadataDto, AssetBalanceTransferMetadataDto, AssetPurchaseMetadataDto,
        AssetSaleMetadataDto, AssetTradeMetadataDto, AssetTransferInMetadataDto,
        AssetTransferOutMetadataDto, CashBalanceTransferMetadataDto, CashTransferInMetadataDto,
        CashTransferOutMetadataDto, CurrencyExchangeMetadataDto, TransactionDto,
        TransactionTypeDto,
    },
};

#[derive(Default)]
pub struct AccountRemovalPlan {
    pub replace: Vec<(Uuid, TransactionDto)>,
    pub repriced: usize,
}

pub fn plan_account_removal(
    shared: Vec<TransactionDto>,
    account_id: Uuid,
    account_name: &str,
) -> anyhow::Result<AccountRemovalPlan> {
    let mut plan = AccountRemovalPlan::default();
    for transaction in shared {
        let transaction_id = transaction
            .transaction_id
            .ok_or_else(|| anyhow::anyhow!("Stored transaction without an id"))?;
        let was_transfer_in = matches!(
            transaction.transaction_type,
            TransactionTypeDto::AssetTransferIn(_)
        );
        let replacement =
            remove_account(transaction, account_id, account_name).ok_or_else(|| {
                anyhow::anyhow!("Transaction {transaction_id} has no entry outside the account")
            })?;
        if !was_transfer_in
            && matches!(
                replacement.transaction_type,
                TransactionTypeDto::AssetTransferIn(_)
            )
        {
            plan.repriced += 1;
        }
        plan.replace.push((transaction_id, replacement));
    }
    Ok(plan)
}

fn remove_account(
    mut transaction: TransactionDto,
    account_id: Uuid,
    account_name: &str,
) -> Option<TransactionDto> {
    use TransactionTypeDto as T;

    transaction
        .fee_entries
        .retain(|fee| fee.entry.account_id != account_id);

    let kept = |entry: &EntryDto| entry.account_id != account_id;
    let cash = |entry: EntryDto| {
        let counterparty = Some(account_name.to_string());
        if entry.quantity > Decimal::ZERO {
            T::CashTransferIn(CashTransferInMetadataDto {
                entry,
                counterparty,
            })
        } else {
            T::CashTransferOut(CashTransferOutMetadataDto {
                entry,
                counterparty,
            })
        }
    };
    let asset = |entry: EntryDto| {
        let counterparty = Some(account_name.to_string());
        if entry.quantity > Decimal::ZERO {
            T::AssetTransferIn(AssetTransferInMetadataDto {
                entry,
                counterparty,
            })
        } else {
            T::AssetTransferOut(AssetTransferOutMetadataDto {
                entry,
                counterparty,
            })
        }
    };
    let pair = |first: EntryDto,
                second: EntryDto,
                first_alone: &dyn Fn(EntryDto) -> T,
                second_alone: &dyn Fn(EntryDto) -> T,
                both: &dyn Fn(EntryDto, EntryDto) -> T| {
        match (kept(&first), kept(&second)) {
            (true, true) => Some(both(first, second)),
            (true, false) => Some(first_alone(first)),
            (false, true) => Some(second_alone(second)),
            (false, false) => None,
        }
    };

    let transaction_type = match transaction.transaction_type {
        T::AssetPurchase(m) => pair(m.purchase, m.sale, &asset, &cash, &|purchase, sale| {
            T::AssetPurchase(AssetPurchaseMetadataDto { purchase, sale })
        }),
        T::AssetSale(m) => pair(m.sale, m.proceeds, &asset, &cash, &|sale, proceeds| {
            T::AssetSale(AssetSaleMetadataDto { sale, proceeds })
        }),
        T::AssetTrade(m) => pair(
            m.outgoing_entry,
            m.incoming_entry,
            &asset,
            &asset,
            &|outgoing_entry, incoming_entry| {
                T::AssetTrade(AssetTradeMetadataDto {
                    outgoing_entry,
                    incoming_entry,
                })
            },
        ),
        T::AssetBalanceTransfer(m) => pair(
            m.outgoing_change,
            m.incoming_change,
            &asset,
            &asset,
            &|outgoing_change, incoming_change| {
                T::AssetBalanceTransfer(AssetBalanceTransferMetadataDto {
                    outgoing_change,
                    incoming_change,
                })
            },
        ),
        T::CashBalanceTransfer(m) => pair(
            m.outgoing_change,
            m.incoming_change,
            &cash,
            &cash,
            &|outgoing_change, incoming_change| {
                T::CashBalanceTransfer(CashBalanceTransferMetadataDto {
                    outgoing_change,
                    incoming_change,
                })
            },
        ),
        T::CurrencyExchange(m) => pair(
            m.outgoing_entry,
            m.incoming_entry,
            &cash,
            &cash,
            &|outgoing_entry, incoming_entry| {
                T::CurrencyExchange(CurrencyExchangeMetadataDto {
                    outgoing_entry,
                    incoming_entry,
                })
            },
        ),
        single => {
            let entry = match &single {
                T::Regular(m) => &m.entry,
                T::CashTransferIn(m) => &m.entry,
                T::CashTransferOut(m) => &m.entry,
                T::CashDividend(m) => &m.entry,
                T::AssetDividend(m) => &m.entry,
                T::AssetTransferOut(m) => &m.entry,
                T::AssetTransferIn(m) => &m.entry,
                T::AccountFees(m) => &m.entry,
                T::Interest(m) => &m.entry,
                T::AssetPurchase(_)
                | T::AssetSale(_)
                | T::AssetTrade(_)
                | T::AssetBalanceTransfer(_)
                | T::CashBalanceTransfer(_)
                | T::CurrencyExchange(_) => unreachable!("two-leg types are matched above"),
            };
            kept(entry).then_some(single)
        }
    };

    match transaction_type {
        Some(transaction_type) => Some(TransactionDto {
            transaction_type,
            ..transaction
        }),
        None if transaction.fee_entries.is_empty() => None,
        None => {
            let fee = transaction.fee_entries.remove(0);
            Some(TransactionDto {
                transaction_type: T::AccountFees(AccountFeesMetadataDto { entry: fee.entry }),
                ..transaction
            })
        }
    }
}

#[cfg(test)]
mod tests {
    use rust_decimal_macros::dec;
    use time::macros::datetime;

    use crate::dtos::{
        fee_entry_dto::FeeEntryDto, fee_entry_types_dto::FeeEntryTypesDto,
        transaction_dto::TransactionVisibilityDto,
    };

    use super::*;

    fn transaction(
        transaction_type: TransactionTypeDto,
        fee_entries: Vec<FeeEntryDto>,
    ) -> TransactionDto {
        TransactionDto {
            transaction_id: Some(Uuid::new_v4()),
            date: datetime!(2026-01-01 0:00 UTC),
            visibility: TransactionVisibilityDto::Default,
            fee_entries,
            transaction_type,
        }
    }

    fn fee(account_id: Uuid) -> FeeEntryDto {
        FeeEntryDto {
            entry: EntryDto::new(1, account_id, dec!(-1)),
            entry_type: FeeEntryTypesDto::Transaction,
        }
    }

    fn transfer(from: Uuid, to: Uuid, fees: Vec<FeeEntryDto>) -> TransactionDto {
        transaction(
            TransactionTypeDto::CashBalanceTransfer(CashBalanceTransferMetadataDto {
                outgoing_change: EntryDto::new(1, from, dec!(-100)),
                incoming_change: EntryDto::new(1, to, dec!(100)),
            }),
            fees,
        )
    }

    #[test]
    fn the_other_side_of_a_transfer_keeps_its_money_and_fees_follow_their_account() {
        let deleted = Uuid::new_v4();
        let kept = Uuid::new_v4();

        let Some(result) = remove_account(
            transfer(deleted, kept, vec![fee(deleted), fee(kept)]),
            deleted,
            "Old pension",
        ) else {
            panic!("expected a replacement");
        };
        let TransactionTypeDto::CashTransferIn(m) = result.transaction_type else {
            panic!("expected a cash transfer in");
        };
        assert_eq!((m.entry.account_id, m.entry.quantity), (kept, dec!(100)));
        assert_eq!(m.counterparty.as_deref(), Some("Old pension"));
        assert_eq!(result.fee_entries.len(), 1);
        assert_eq!(result.fee_entries[0].entry.account_id, kept);
    }

    #[test]
    fn a_fee_left_in_another_account_survives_as_an_account_fee() {
        let deleted = Uuid::new_v4();
        let other = Uuid::new_v4();
        let both_legs_deleted = transfer(deleted, deleted, vec![fee(other)]);

        let Some(result) = remove_account(both_legs_deleted, deleted, "x") else {
            panic!("expected a replacement");
        };
        let TransactionTypeDto::AccountFees(m) = result.transaction_type else {
            panic!("expected account fees");
        };
        assert_eq!((m.entry.account_id, m.entry.quantity), (other, dec!(-1)));
        assert!(result.fee_entries.is_empty());
        assert!(remove_account(transfer(deleted, deleted, vec![]), deleted, "x").is_none());
    }
}
