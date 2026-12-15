use std::collections::{HashMap, HashSet};

use anyhow::Context;
use connectors::models::notification::NotificationPayment;
use connectors::models::{MappedTransaction, ProviderTransaction};
use connectors::notifications::mapper::{external_id, map_payment};
use itertools::Itertools;
use uuid::Uuid;

use crate::dtos::connectors::{
    NotificationCaptureDto, NotificationCaptureResultDto, NotificationContentDto,
    NotificationOutcomeDto, NotificationPaymentDto,
};
use crate::dtos::transaction_dto::TransactionVisibilityDto;
use crate::entities::connectors::bank_ingestion::BankIngestionWrites;
use crate::entities::connectors::provider_transaction_import::ProviderTransactionImport;

pub(crate) struct NotificationUpload {
    captures: Vec<NotificationCaptureDto>,
    results: HashMap<String, NotificationCaptureResultDto>,
    routed: Vec<RoutedPayment>,
    bindings: HashMap<(String, Uuid), Uuid>,
    recorded: HashMap<String, (NotificationOutcomeDto, Option<Uuid>)>,
    awaiting_write: Vec<String>,
}

struct RoutedPayment {
    capture_id: String,
    app_id: String,
    account_id: Uuid,
    category_id: Option<i32>,
    transaction: ProviderTransaction,
}

impl RoutedPayment {
    fn payment(&self) -> NotificationPaymentDto {
        payment_of(&self.transaction, Some(self.account_id))
    }
}

impl NotificationUpload {
    pub fn new(captures: Vec<NotificationCaptureDto>) -> Self {
        Self {
            captures: captures
                .into_iter()
                .unique_by(|capture| capture.id.clone())
                .collect(),
            results: HashMap::new(),
            routed: Vec::new(),
            bindings: HashMap::new(),
            recorded: HashMap::new(),
            awaiting_write: Vec::new(),
        }
    }

    pub fn has_text(&self) -> bool {
        self.captures
            .iter()
            .any(|capture| matches!(capture.content, NotificationContentDto::Text { .. }))
    }

    pub fn external_ids(&self) -> Vec<String> {
        self.captures
            .iter()
            .map(|capture| external_id(&capture.app_id, &capture.id))
            .collect()
    }

    pub fn add_seen(&mut self, seen: HashMap<String, Option<Uuid>>) {
        for capture in &self.captures {
            if let Some(transaction_id) = seen.get(&external_id(&capture.app_id, &capture.id)) {
                self.results.insert(
                    capture.id.clone(),
                    result(
                        capture,
                        NotificationOutcomeDto::AlreadySeen,
                        *transaction_id,
                        None,
                    ),
                );
            }
        }
    }

    pub fn add_binding(&mut self, app_id: String, account_id: Uuid, binding_id: Uuid) {
        self.bindings.insert((app_id, account_id), binding_id);
    }

    pub fn has_fresh(&self) -> bool {
        self.fresh().next().is_some()
    }

    pub fn unread_texts(&self) -> Vec<&NotificationCaptureDto> {
        self.fresh()
            .filter(|capture| matches!(capture.content, NotificationContentDto::Text { .. }))
            .collect()
    }

    pub fn add_readings(
        &mut self,
        mut readings: HashMap<String, Option<NotificationPaymentDto>>,
        routable: &[Uuid],
    ) {
        let mut settled = Vec::new();
        let mut routed = Vec::new();
        for capture in self.fresh() {
            let (payment, account_id, category_id) = match &capture.content {
                NotificationContentDto::Parsed {
                    account_id,
                    amount,
                    currency,
                    description,
                    category_id,
                } => (
                    NotificationPayment {
                        app_id: capture.app_id.clone(),
                        notification_id: capture.id.clone(),
                        posted_at: capture.posted_at,
                        amount: *amount,
                        currency: currency.clone(),
                        description: description.clone(),
                        read_from_text: None,
                    },
                    Some(*account_id),
                    *category_id,
                ),
                NotificationContentDto::Text { title, text } => {
                    match readings.remove(&capture.id).flatten() {
                        Some(reading) => (
                            NotificationPayment {
                                app_id: capture.app_id.clone(),
                                notification_id: capture.id.clone(),
                                posted_at: capture.posted_at,
                                amount: reading.amount,
                                currency: reading.currency,
                                description: reading.description,
                                read_from_text: Some(format!("{title}\n{text}")),
                            },
                            reading.account_id,
                            None,
                        ),
                        None => {
                            settled.push(result(
                                capture,
                                NotificationOutcomeDto::Ignored,
                                None,
                                None,
                            ));
                            continue;
                        }
                    }
                }
            };
            let transaction = match map_payment(&payment) {
                MappedTransaction::Provider(transaction) => transaction,
                MappedTransaction::Skipped(skipped) => {
                    tracing::warn!(reason = %skipped.reason, "payment notification ignored");
                    settled.push(result(capture, NotificationOutcomeDto::Ignored, None, None));
                    continue;
                }
            };
            match account_id.filter(|account_id| routable.contains(account_id)) {
                Some(account_id) => routed.push(RoutedPayment {
                    capture_id: capture.id.clone(),
                    app_id: capture.app_id.clone(),
                    account_id,
                    category_id,
                    transaction,
                }),
                None => settled.push(result(
                    capture,
                    NotificationOutcomeDto::Unrouted,
                    None,
                    Some(payment_of(&transaction, None)),
                )),
            }
        }
        self.routed.extend(routed);
        for settled in settled {
            self.results.insert(settled.id.clone(), settled);
        }
    }

    pub fn currencies(&self) -> HashSet<String> {
        self.routed
            .iter()
            .map(|routed| routed.transaction.currency.clone())
            .collect()
    }

    pub fn add_known_currencies(&mut self, known: &HashMap<String, i32>) {
        let (kept, unknown): (Vec<RoutedPayment>, Vec<RoutedPayment>) =
            std::mem::take(&mut self.routed)
                .into_iter()
                .partition(|routed| known.contains_key(&routed.transaction.currency));
        self.routed = kept;
        for routed in unknown {
            self.results.insert(
                routed.capture_id.clone(),
                NotificationCaptureResultDto {
                    id: routed.capture_id.clone(),
                    outcome: NotificationOutcomeDto::Ignored,
                    transaction_id: None,
                    payment: Some(routed.payment()),
                },
            );
        }
    }

    pub fn has_routed(&self) -> bool {
        !self.routed.is_empty()
    }

    pub fn unbound(&self) -> Vec<(String, Uuid)> {
        self.routed
            .iter()
            .map(|routed| (routed.app_id.clone(), routed.account_id))
            .filter(|key| !self.bindings.contains_key(key))
            .unique()
            .collect()
    }

    pub fn chosen_categories(&self) -> HashSet<i32> {
        self.routed
            .iter()
            .filter_map(|routed| routed.category_id)
            .collect()
    }

    pub fn add_valid_categories(&mut self, valid: &HashSet<i32>) {
        for routed in &mut self.routed {
            routed.category_id = routed
                .category_id
                .filter(|category_id| valid.contains(category_id));
        }
    }

    // Each app's batch is matched after the previous one is written, so two apps reporting one
    // payment in the same upload find each other.
    pub fn batches(
        &self,
        visibility: TransactionVisibilityDto,
    ) -> anyhow::Result<Vec<Vec<ProviderTransactionImport>>> {
        let mut batches: Vec<(Uuid, Vec<&RoutedPayment>)> = self
            .routed
            .iter()
            .map(|routed| {
                let binding_id = *self
                    .bindings
                    .get(&(routed.app_id.clone(), routed.account_id))
                    .context("a routed payment's app and account have a binding")?;
                Ok((binding_id, routed))
            })
            .collect::<anyhow::Result<Vec<_>>>()?
            .into_iter()
            .into_group_map()
            .into_iter()
            .collect();
        batches.sort_by_key(|(_, batch)| batch.iter().map(|routed| routed.transaction.date).min());
        Ok(batches
            .into_iter()
            .map(|(binding_id, batch)| {
                batch
                    .into_iter()
                    .map(|routed| {
                        ProviderTransactionImport::new(
                            routed.transaction.clone(),
                            routed.account_id,
                            visibility,
                            binding_id,
                            routed.category_id,
                        )
                    })
                    .collect()
            })
            .collect())
    }

    pub fn add_matches(&mut self, writes: &BankIngestionWrites) {
        for link in &writes.links {
            self.recorded.insert(
                link.external_id.clone(),
                (NotificationOutcomeDto::Attached, link.transaction_id),
            );
        }
        for held in &writes.held {
            self.recorded.insert(
                held.external_id.clone(),
                (
                    if held.candidate_ids.is_empty() {
                        NotificationOutcomeDto::AwaitingApproval
                    } else {
                        NotificationOutcomeDto::Held
                    },
                    None,
                ),
            );
        }
        self.awaiting_write = writes
            .rows
            .iter()
            .map(|(row, _)| row.external_id.clone())
            .collect();
    }

    pub fn add_written(&mut self, written: Vec<Uuid>) {
        for (external_id, transaction_id) in std::mem::take(&mut self.awaiting_write)
            .into_iter()
            .zip(written)
        {
            self.recorded.insert(
                external_id,
                (NotificationOutcomeDto::Created, Some(transaction_id)),
            );
        }
    }

    pub fn to_categorize(&self) -> Vec<Uuid> {
        self.routed
            .iter()
            .filter(|routed| routed.category_id.is_none())
            .filter_map(
                |routed| match self.recorded.get(&routed.transaction.external_id) {
                    Some((NotificationOutcomeDto::Created, transaction_id)) => *transaction_id,
                    _ => None,
                },
            )
            .collect()
    }

    pub fn results(mut self) -> Vec<NotificationCaptureResultDto> {
        for routed in &self.routed {
            let (outcome, transaction_id) = match self
                .recorded
                .remove(&routed.transaction.external_id)
            {
                Some(recorded) => recorded,
                None => {
                    tracing::error!(
                        capture_id = %routed.capture_id,
                        "a routed payment was neither written, attached nor held; reported as ignored"
                    );
                    (NotificationOutcomeDto::Ignored, None)
                }
            };
            self.results.insert(
                routed.capture_id.clone(),
                NotificationCaptureResultDto {
                    id: routed.capture_id.clone(),
                    outcome,
                    transaction_id,
                    payment: Some(routed.payment()),
                },
            );
        }
        self.captures
            .iter()
            .filter_map(|capture| self.results.remove(&capture.id))
            .collect()
    }

    fn fresh(&self) -> impl Iterator<Item = &NotificationCaptureDto> {
        self.captures
            .iter()
            .filter(|capture| !self.results.contains_key(&capture.id))
    }
}

fn payment_of(
    transaction: &ProviderTransaction,
    account_id: Option<Uuid>,
) -> NotificationPaymentDto {
    NotificationPaymentDto {
        account_id,
        amount: transaction.amount,
        currency: transaction.currency.clone(),
        description: transaction.description.clone(),
    }
}

fn result(
    capture: &NotificationCaptureDto,
    outcome: NotificationOutcomeDto,
    transaction_id: Option<Uuid>,
    payment: Option<NotificationPaymentDto>,
) -> NotificationCaptureResultDto {
    NotificationCaptureResultDto {
        id: capture.id.clone(),
        outcome,
        transaction_id,
        payment,
    }
}
