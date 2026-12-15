use rust_decimal::Decimal;
use time::OffsetDateTime;

pub struct NotificationPayment {
    pub app_id: String,
    pub notification_id: String,
    pub posted_at: OffsetDateTime,
    pub amount: Decimal,
    pub currency: String,
    pub description: String,
    pub read_from_text: Option<String>,
}
