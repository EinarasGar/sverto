use sqlx::types::Uuid;

#[derive(sqlx::FromRow, Debug)]
pub struct CounterpartyModel {
    pub id: Uuid,
    pub name: String,
}

#[derive(Clone)]
pub struct AddTransactionCounterpartyModel {
    pub transaction_id: Uuid,
    pub user_id: Uuid,
    pub name: String,
}

#[derive(sqlx::FromRow, Debug)]
pub struct TransactionCounterpartyModel {
    pub transaction_id: Uuid,
    pub name: String,
}
