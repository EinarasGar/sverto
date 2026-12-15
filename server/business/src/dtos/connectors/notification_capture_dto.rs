use rust_decimal::Decimal;
use time::OffsetDateTime;
use uuid::Uuid;

pub struct NotificationCaptureDto {
    pub id: String,
    pub app_id: String,
    pub app_name: String,
    pub posted_at: OffsetDateTime,
    pub content: NotificationContentDto,
}

pub enum NotificationContentDto {
    Text {
        title: String,
        text: String,
    },
    Parsed {
        account_id: Uuid,
        amount: Decimal,
        currency: String,
        description: String,
        category_id: Option<i32>,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum NotificationOutcomeDto {
    Created,
    Attached,
    Held,
    AwaitingApproval,
    AlreadySeen,
    Ignored,
    Unrouted,
}

#[derive(Debug, Clone, PartialEq)]
pub struct NotificationPaymentDto {
    pub account_id: Option<Uuid>,
    pub amount: Decimal,
    pub currency: String,
    pub description: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct NotificationCaptureResultDto {
    pub id: String,
    pub outcome: NotificationOutcomeDto,
    pub transaction_id: Option<Uuid>,
    pub payment: Option<NotificationPaymentDto>,
}
