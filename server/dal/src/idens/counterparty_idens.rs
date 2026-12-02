use sea_query::Iden;

pub enum CounterpartiesIden {
    Table,
    Id,
    UserId,
    Name,
}

impl Iden for CounterpartiesIden {
    fn unquoted(&self) -> &str {
        match self {
            Self::Table => "counterparties",
            Self::Id => "id",
            Self::UserId => "user_id",
            Self::Name => "name",
        }
    }
}

pub enum TransactionCounterpartiesIden {
    Table,
    TransactionId,
    CounterpartyId,
}

impl Iden for TransactionCounterpartiesIden {
    fn unquoted(&self) -> &str {
        match self {
            Self::Table => "transaction_counterparties",
            Self::TransactionId => "transaction_id",
            Self::CounterpartyId => "counterparty_id",
        }
    }
}
