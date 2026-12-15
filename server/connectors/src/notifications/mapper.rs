use std::str::FromStr;

use rust_decimal::Decimal;

use crate::models::notification::NotificationPayment;
use crate::models::{MappedTransaction, ProviderCashKind, ProviderTransaction, SkippedTransaction};

const GROUP_SEPARATORS: [char; 6] = ['.', ',', '\'', ' ', '\u{a0}', '\u{202f}'];

pub fn external_id(app_id: &str, notification_id: &str) -> String {
    format!("{app_id}:{notification_id}")
}

pub fn map_payment(payment: &NotificationPayment) -> MappedTransaction {
    let external_id = external_id(&payment.app_id, &payment.notification_id);
    if let Some(text) = &payment.read_from_text {
        if !shows_amount(text, payment.amount) {
            return MappedTransaction::Skipped(SkippedTransaction {
                external_id,
                reason: "the read amount is not written in the notification".to_string(),
            });
        }
    }
    MappedTransaction::Provider(ProviderTransaction {
        external_id,
        amount: payment.amount,
        currency: payment.currency.trim().to_uppercase(),
        date: payment.posted_at,
        description: payment.description.trim().to_string(),
        asset_identifier: None,
        quantity: None,
        counterparty_iban: None,
        counterparty_name: None,
        instrument: None,
        cash_kind: ProviderCashKind::Other,
    })
}

fn shows_amount(text: &str, amount: Decimal) -> bool {
    let amount = amount.abs();
    number_runs(text).iter().any(|run| {
        let pieces: Vec<&str> = run.split(is_space).collect();
        (0..pieces.len()).any(|start| {
            (start + 1..=pieces.len())
                .any(|end| readings(&pieces[start..end].join(" ")).contains(&amount))
        })
    })
}

fn is_space(character: char) -> bool {
    matches!(character, ' ' | '\u{a0}' | '\u{202f}')
}

fn number_runs(text: &str) -> Vec<String> {
    let characters: Vec<char> = text.chars().collect();
    let mut runs = Vec::new();
    let mut run = String::new();
    for (index, &character) in characters.iter().enumerate() {
        let joins_digits = GROUP_SEPARATORS.contains(&character)
            && run.ends_with(|c: char| c.is_ascii_digit())
            && characters
                .get(index + 1)
                .is_some_and(|next| next.is_ascii_digit());
        if character.is_ascii_digit() || joins_digits {
            run.push(character);
        } else if !run.is_empty() {
            runs.push(std::mem::take(&mut run));
        }
    }
    if !run.is_empty() {
        runs.push(run);
    }
    runs
}

fn readings(number: &str) -> Vec<Decimal> {
    let groups: Vec<&str> = number.split(GROUP_SEPARATORS).collect();
    let [first, rest @ ..] = groups.as_slice() else {
        return Vec::new();
    };
    let mut readings = Vec::new();
    if rest.iter().all(|group| group.len() == 3) {
        readings.extend(Decimal::from_str(&groups.concat()).ok());
    }
    let decimal_mark = number.chars().rev().find(|c| GROUP_SEPARATORS.contains(c));
    if let (Some('.' | ','), [middle @ .., fraction]) = (decimal_mark, rest) {
        if middle.iter().all(|group| group.len() == 3) {
            let whole = [*first].iter().chain(middle).copied().collect::<String>();
            readings.extend(Decimal::from_str(&format!("{whole}.{fraction}")).ok());
        }
    }
    readings
}

#[cfg(test)]
mod tests {
    use rust_decimal_macros::dec;

    use super::*;

    #[test]
    fn an_amount_counts_only_when_the_text_writes_that_number() {
        for (text, amount) in [
            ("Paid €12.50 at Tesco", dec!(-12.5)),
            ("Mokėjimas 1 234,56 EUR, MAXIMA", dec!(-1234.56)),
            ("You received 1,200.00 GBP", dec!(1200)),
            ("Order 5 12.50 EUR", dec!(-12.50)),
            ("$10.00 (€9.21) at Amazon", dec!(-9.21)),
            ("Card *4821: 7 EUR", dec!(-7)),
        ] {
            assert!(shows_amount(text, amount), "{text} shows {amount}");
        }
        for (text, amount) in [
            ("Paid €12.50 at Tesco", dec!(-1250)),
            ("Paid €12.50 at Tesco", dec!(-50)),
            ("Paid €12.50 at Tesco", dec!(-13)),
            ("$10.00 (€9.21) at Amazon", dec!(-10.21)),
            ("Your code is 482193", dec!(-48.21)),
        ] {
            assert!(!shows_amount(text, amount), "{text} doesn't show {amount}");
        }
    }
}
