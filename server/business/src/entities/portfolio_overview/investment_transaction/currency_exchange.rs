use rust_decimal::Decimal;
use time::OffsetDateTime;
use uuid::Uuid;

use crate::entities::portfolio_overview::portfolio::{Portfolio, PortfolioAction};

#[derive(Clone, Debug)]
pub struct CurrencyExchange {
    pub date: OffsetDateTime,
    pub outgoing_account_id: Uuid,
    pub outgoing_asset_id: i32,
    pub outgoing_units: Decimal,
    pub incoming_account_id: Uuid,
    pub incoming_asset_id: i32,
    pub incoming_units: Decimal,
    pub fees: Decimal,
}

impl PortfolioAction for CurrencyExchange {
    fn update_porfolio(&self, portfolio: &mut Portfolio) {
        let source = portfolio.get_cash_portfolio(self.outgoing_account_id, self.outgoing_asset_id);
        source.add_units(-self.outgoing_units - self.fees);
        source.add_fees(self.fees);

        portfolio
            .get_cash_portfolio(self.incoming_account_id, self.incoming_asset_id)
            .add_units(self.incoming_units);
    }

    fn date(&self) -> OffsetDateTime {
        self.date
    }
}

#[cfg(test)]
mod tests {
    use rust_decimal_macros::dec;
    use time::macros::datetime;

    use crate::entities::portfolio_overview::investment_transaction::cash_transfer_in::CashTransferIn;

    use super::*;

    #[test]
    fn an_exchange_moves_each_currency_in_its_own_account_and_opens_no_position() {
        let mut portfolio = Portfolio::new();
        let current = Uuid::new_v4();
        let savings = Uuid::new_v4();

        let input: Vec<Box<dyn PortfolioAction>> = vec![
            Box::new(CashTransferIn {
                asset_id: 1,
                account_id: current,
                fees: dec!(0),
                units: dec!(1000),
                date: datetime!(2000-03-22 00:00:00 UTC),
            }),
            Box::new(CurrencyExchange {
                date: datetime!(2000-03-23 00:00:00 UTC),
                outgoing_account_id: current,
                outgoing_asset_id: 1,
                outgoing_units: dec!(100),
                incoming_account_id: savings,
                incoming_asset_id: 2,
                incoming_units: dec!(115),
                fees: dec!(2),
            }),
        ];

        portfolio.process_transactions(input);

        let accounts = portfolio.account_portfolios();
        let sold = &accounts[&current].cash_portfolios[&1];
        assert_eq!(sold.units(), dec!(898));
        assert_eq!(sold.fees(), dec!(2));
        assert_eq!(accounts[&savings].cash_portfolios[&2].units(), dec!(115));
        assert!(accounts
            .values()
            .all(|account| account.asset_portfolios.is_empty()));
    }
}
