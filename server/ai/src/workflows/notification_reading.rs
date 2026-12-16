use std::collections::HashMap;
use std::str::FromStr;
use std::sync::Arc;

use rig::agent::AgentBuilder;
use rig::completion::{Effort, OnUnsupported};
use rust_decimal::Decimal;

use crate::config::AiConfig;
use crate::conversation::Conversation;
use crate::conversation_provider::NoHistory;
use crate::models::agent::StructuredAgent;
use crate::models::chat::{ChatTurn, Persistence, StructuredOutput};
use crate::models::error::AiError;
use crate::models::notification::{
    CompactNotificationReading, CompactNotificationReadings, NotificationAccount, NotificationLine,
    NotificationPrompt, NotificationReading, NotificationReadingRun, PromptAccount,
    PromptNotification,
};
use crate::provider::{completion_model, reasoning};
use crate::rate_limit_provider::RateLimitProvider;

const MAX_OUTPUT_TOKENS: u64 = 4096;

const SYSTEM_PROMPT: &str = r#"You read phone notifications from banking, card and wallet apps for a personal finance app and say which ones are payments. The text can be in any language.

A payment is money that has moved in one of the user's accounts:
- card payments, contactless and wallet taps, online purchases, direct debits, cash withdrawals and outgoing transfers ("paid", "spent", "you paid", "purchase", "withdrawal"): money out, negative amount;
- refunds, cashback, incoming transfers and salary ("refund", "received"): money in, positive amount.

Not payments (answer with every field null except index): holds, pre-authorisations and payments that are pending, authorised or reserved but not completed; declined or failed payments; requests to confirm or approve a payment; one-time and verification codes; offers and marketing; balance alerts and statements; bills that are due; payment requests from other people; released or reversed holds.

For each payment:
- amount: the amount exactly as the notification shows it, with the sign for its direction. When a foreign purchase shows both the foreign amount and the amount charged to the account, use the charged amount and its currency. Never compute, convert or round an amount; only copy one that is written in the notification.
- currency: the ISO code of that amount. Map symbols to codes (€ = EUR, £ = GBP, $ = USD unless the app or text says otherwise).
- account: the index of the user's account the money moved in. Use card or account number endings, the account name, the app and the currency. Null when you can't tell.
- description: the merchant or the other person as written, without card numbers or amounts.
"#;

#[tracing::instrument(level = "debug", skip_all, fields(notifications = notifications.len()))]
pub async fn read_notifications<R>(
    config: &AiConfig,
    rate_limit: Arc<R>,
    notifications: &[NotificationLine],
    accounts: &[NotificationAccount],
) -> Result<NotificationReadingRun, AiError>
where
    R: RateLimitProvider,
{
    let agent = StructuredAgent::<CompactNotificationReadings>::new(
        reasoning(
            AgentBuilder::new(completion_model(config)),
            config,
            Effort::Low,
        )
        .preamble(SYSTEM_PROMPT)
        .max_tokens(MAX_OUTPUT_TOKENS)
        .temperature(0.0)
        .on_unsupported(OnUnsupported::Ignore),
        config.model.clone(),
    );
    let prompt = NotificationPrompt {
        accounts: accounts
            .iter()
            .enumerate()
            .map(|(index, account)| PromptAccount {
                index,
                name: &account.name,
                account_type: &account.account_type,
                currency: account.currency.as_deref(),
                numbers_ending_in: &account.identifier_endings,
            })
            .collect(),
        notifications: notifications
            .iter()
            .enumerate()
            .map(|(index, line)| PromptNotification {
                index,
                app: &line.app_name,
                title: &line.title,
                text: &line.text,
            })
            .collect(),
    };
    let message =
        serde_json::to_string(&prompt).map_err(|error| AiError::unknown(error.to_string()))?;
    // Ephemeral: the prompt holds the notification text, which is never stored.
    let StructuredOutput { value, usage } = Conversation::new(Arc::new(NoHistory), rate_limit)
        .run_structured(
            agent,
            ChatTurn::Message {
                message,
                file_ids: Vec::new(),
            },
            Persistence::Ephemeral,
        )
        .await?;

    let mut answers: HashMap<usize, CompactNotificationReading> = value
        .items
        .into_iter()
        .filter_map(|item| Some((usize::try_from(item.index).ok()?, item)))
        .collect();
    let readings = (0..notifications.len())
        .map(|index| {
            let answer = answers
                .remove(&index)
                .ok_or_else(|| AiError::InvalidAnswer {
                    detail: format!("no answer for notification {index}"),
                })?;
            Ok(reading(answer, accounts))
        })
        .collect::<Result<Vec<_>, AiError>>()?;
    Ok(NotificationReadingRun { readings, usage })
}

fn reading(
    answer: CompactNotificationReading,
    accounts: &[NotificationAccount],
) -> NotificationReading {
    let (Some(amount), Some(currency)) = (answer.amount, answer.currency) else {
        return NotificationReading::NotAPayment;
    };
    let Ok(amount) = Decimal::from_str(amount.trim()) else {
        tracing::warn!("the model's amount is not a number; the notification is ignored");
        return NotificationReading::NotAPayment;
    };
    if amount.is_zero() {
        return NotificationReading::NotAPayment;
    }
    NotificationReading::Payment {
        account_id: answer
            .account
            .and_then(|account| usize::try_from(account).ok())
            .and_then(|account| accounts.get(account))
            .map(|account| account.id),
        amount,
        currency: currency.trim().to_uppercase(),
        description: answer.description.unwrap_or_default().trim().to_string(),
    }
}
