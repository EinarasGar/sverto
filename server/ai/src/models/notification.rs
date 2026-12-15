use rust_decimal::Decimal;
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::models::chat::TokenUsage;

pub struct NotificationLine {
    pub app_name: String,
    pub title: String,
    pub text: String,
}

pub struct NotificationAccount {
    pub id: Uuid,
    pub name: String,
    pub account_type: String,
    pub currency: Option<String>,
    pub identifier_endings: Vec<String>,
}

#[derive(Debug, Clone, PartialEq)]
pub enum NotificationReading {
    NotAPayment,
    Payment {
        account_id: Option<Uuid>,
        amount: Decimal,
        currency: String,
        description: String,
    },
}

pub struct NotificationReadingRun {
    pub readings: Vec<NotificationReading>,
    pub usage: TokenUsage,
}

#[derive(Serialize)]
pub(crate) struct NotificationPrompt<'a> {
    pub accounts: Vec<PromptAccount<'a>>,
    pub notifications: Vec<PromptNotification<'a>>,
}

#[derive(Serialize)]
pub(crate) struct PromptAccount<'a> {
    pub index: usize,
    pub name: &'a str,
    #[serde(rename = "type")]
    pub account_type: &'a str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub currency: Option<&'a str>,
    #[serde(skip_serializing_if = "<[String]>::is_empty")]
    pub numbers_ending_in: &'a [String],
}

#[derive(Serialize)]
pub(crate) struct PromptNotification<'a> {
    pub index: usize,
    pub app: &'a str,
    pub title: &'a str,
    pub text: &'a str,
}

#[derive(Debug, Deserialize, JsonSchema)]
pub struct CompactNotificationReadings {
    #[schemars(description = "One entry per notification, in any order.")]
    pub items: Vec<CompactNotificationReading>,
}

// The integers are i64, not unsigned: schemars gives unsigned ones a `minimum`, which Anthropic's
// structured output rejects.
#[derive(Debug, Deserialize, JsonSchema)]
pub struct CompactNotificationReading {
    pub index: i64,
    #[schemars(
        description = "Signed amount as written digits with a dot decimal point, negative when money left the account (\"-12.50\"); null when the notification is not a payment."
    )]
    pub amount: Option<String>,
    #[schemars(
        description = "ISO 4217 code of the amount, e.g. \"EUR\"; null when not a payment."
    )]
    pub currency: Option<String>,
    #[schemars(description = "Index of the account the money moved in; null when unsure.")]
    pub account: Option<i64>,
    #[schemars(description = "Merchant or counterparty, short; null when not a payment.")]
    pub description: Option<String>,
}
