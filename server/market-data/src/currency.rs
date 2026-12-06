use rust_decimal::Decimal;

pub struct QuoteCurrency {
    pub iso: String,
    pub divisor: Decimal,
}

pub fn quote_currency(listed_currency: &str) -> QuoteCurrency {
    let (iso, divisor) = match listed_currency {
        "GBp" | "GBX" => ("GBP", Decimal::ONE_HUNDRED),
        "ZAc" | "ZAC" => ("ZAR", Decimal::ONE_HUNDRED),
        "ILA" => ("ILS", Decimal::ONE_HUNDRED),
        other => (other, Decimal::ONE),
    };
    QuoteCurrency {
        iso: iso.to_ascii_uppercase(),
        divisor,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn london_pence_become_pounds() {
        let currency = quote_currency("GBp");
        assert_eq!(currency.iso, "GBP");
        assert_eq!(currency.divisor, Decimal::ONE_HUNDRED);
    }
}
