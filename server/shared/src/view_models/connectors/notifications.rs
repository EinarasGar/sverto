#[cfg(feature = "backend")]
use business::dtos::connectors::{
    NotificationCaptureDto, NotificationCaptureResultDto, NotificationContentDto,
    NotificationOutcomeDto, NotificationWriteModeDto,
};
use rust_decimal::Decimal;
use serde::{Deserialize, Serialize};
use time::serde::timestamp;
use utoipa::ToSchema;
use uuid::Uuid;

#[cfg(feature = "backend")]
use crate::view_models::transactions::value_types::IntoDecimal;
use crate::view_models::transactions::value_types::NonZeroAmount;

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct CreateNotificationCapturesRequestViewModel {
    pub items: Vec<NotificationCaptureViewModel>,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct NotificationCaptureViewModel {
    /// Stable id the device gives the notification; an app's update of a shown notification keeps it.
    pub id: String,
    pub app_id: String,
    pub app_name: String,
    #[serde(with = "timestamp")]
    #[schema(value_type = i64)]
    pub posted_at: time::OffsetDateTime,
    pub content: NotificationContentViewModel,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum NotificationContentViewModel {
    Text {
        title: String,
        text: String,
    },
    Parsed {
        account_id: Uuid,
        #[schema(value_type = f64)]
        amount: NonZeroAmount,
        currency: String,
        description: String,
        /// Category the device chose; one the user can't use falls back to the import category.
        #[serde(default)]
        category_id: Option<i32>,
    },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum NotificationCaptureOutcome {
    Created,
    Attached,
    Held,
    AwaitingApproval,
    AlreadySeen,
    Ignored,
    Unrouted,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct NotificationCaptureResultViewModel {
    pub id: String,
    pub outcome: NotificationCaptureOutcome,
    pub transaction_id: Option<Uuid>,
    pub account_id: Option<Uuid>,
    #[serde(default, with = "rust_decimal::serde::arbitrary_precision_option")]
    #[schema(value_type = Option<f64>)]
    pub amount: Option<Decimal>,
    pub currency: Option<String>,
    pub description: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct CreateNotificationCapturesResponseViewModel {
    pub results: Vec<NotificationCaptureResultViewModel>,
}

#[cfg(feature = "backend")]
impl From<NotificationCaptureViewModel> for NotificationCaptureDto {
    fn from(item: NotificationCaptureViewModel) -> Self {
        Self {
            id: item.id,
            app_id: item.app_id,
            app_name: item.app_name,
            posted_at: item.posted_at,
            content: match item.content {
                NotificationContentViewModel::Text { title, text } => {
                    NotificationContentDto::Text { title, text }
                }
                NotificationContentViewModel::Parsed {
                    account_id,
                    amount,
                    currency,
                    description,
                    category_id,
                } => NotificationContentDto::Parsed {
                    account_id,
                    amount: amount.into_decimal(),
                    currency,
                    description,
                    category_id,
                },
            },
        }
    }
}

#[cfg(feature = "backend")]
impl From<NotificationOutcomeDto> for NotificationCaptureOutcome {
    fn from(outcome: NotificationOutcomeDto) -> Self {
        match outcome {
            NotificationOutcomeDto::Created => Self::Created,
            NotificationOutcomeDto::Attached => Self::Attached,
            NotificationOutcomeDto::Held => Self::Held,
            NotificationOutcomeDto::AwaitingApproval => Self::AwaitingApproval,
            NotificationOutcomeDto::AlreadySeen => Self::AlreadySeen,
            NotificationOutcomeDto::Ignored => Self::Ignored,
            NotificationOutcomeDto::Unrouted => Self::Unrouted,
        }
    }
}

#[cfg(feature = "backend")]
impl From<NotificationCaptureResultDto> for NotificationCaptureResultViewModel {
    fn from(result: NotificationCaptureResultDto) -> Self {
        let payment = result.payment;
        Self {
            id: result.id,
            outcome: result.outcome.into(),
            transaction_id: result.transaction_id,
            account_id: payment.as_ref().and_then(|payment| payment.account_id),
            amount: payment.as_ref().map(|payment| payment.amount),
            currency: payment.as_ref().map(|payment| payment.currency.clone()),
            description: payment.map(|payment| payment.description),
        }
    }
}

/// How payments read from notifications are added: `trusted` writes them as normal transactions,
/// `ghost` writes them marked for review, `ask` holds each new one until the user adds or
/// discards it. Payments matched to a transaction already in the ledger attach in every mode.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum NotificationWriteMode {
    Trusted,
    Ghost,
    Ask,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct NotificationSettingsViewModel {
    /// `null` until the user chooses; uploads are refused until then.
    pub write_mode: Option<NotificationWriteMode>,
}

#[derive(Clone, Debug, Serialize, Deserialize, ToSchema)]
pub struct UpdateNotificationSettingsRequestViewModel {
    pub write_mode: NotificationWriteMode,
}

#[cfg(feature = "backend")]
impl From<NotificationWriteModeDto> for NotificationWriteMode {
    fn from(mode: NotificationWriteModeDto) -> Self {
        match mode {
            NotificationWriteModeDto::Trusted => Self::Trusted,
            NotificationWriteModeDto::Ghost => Self::Ghost,
            NotificationWriteModeDto::Ask => Self::Ask,
        }
    }
}

#[cfg(feature = "backend")]
impl From<NotificationWriteMode> for NotificationWriteModeDto {
    fn from(mode: NotificationWriteMode) -> Self {
        match mode {
            NotificationWriteMode::Trusted => Self::Trusted,
            NotificationWriteMode::Ghost => Self::Ghost,
            NotificationWriteMode::Ask => Self::Ask,
        }
    }
}
