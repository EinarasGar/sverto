use std::collections::HashSet;

use crate::errors::FieldError;
use crate::view_models::connectors::create_import::CreateConnectorImportRequestViewModel;
use crate::view_models::connectors::notifications::{
    CreateNotificationCapturesRequestViewModel, NotificationContentViewModel,
};
use crate::view_models::transactions::validation::Validatable;

impl Validatable for CreateConnectorImportRequestViewModel {
    fn validate(&self) -> Result<(), Vec<FieldError>> {
        if self.accounts.is_empty() {
            return Err(vec![FieldError {
                field: "accounts".to_string(),
                message: "Pick at least one account to import.".to_string(),
            }]);
        }
        let mut seen = HashSet::new();
        let errors: Vec<FieldError> = self
            .accounts
            .iter()
            .enumerate()
            .filter(|(_, account)| !seen.insert(account.provider_account_id.as_str()))
            .map(|(index, _)| FieldError {
                field: format!("accounts[{index}].provider_account_id"),
                message: "Each bank account can be imported once.".to_string(),
            })
            .collect();
        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }
}

impl Validatable for CreateNotificationCapturesRequestViewModel {
    fn validate(&self) -> Result<(), Vec<FieldError>> {
        let mut errors = Vec::new();
        let mut error = |index: usize, field: &str, message: &str| {
            errors.push(FieldError {
                field: format!("items[{index}].{field}"),
                message: message.to_string(),
            })
        };
        for (index, item) in self.items.iter().enumerate() {
            if item.id.trim().is_empty() {
                error(index, "id", "Give every notification an id.");
            }
            if item.app_id.trim().is_empty() {
                error(index, "app_id", "Say which app posted the notification.");
            }
            match &item.content {
                NotificationContentViewModel::Text { title, text } => {
                    if title.trim().is_empty() && text.trim().is_empty() {
                        error(index, "content.text", "The notification has no text.");
                    }
                }
                NotificationContentViewModel::Parsed { currency, .. } => {
                    if currency.trim().is_empty() {
                        error(index, "content.currency", "Give the payment's currency.");
                    }
                }
            }
        }
        if errors.is_empty() {
            Ok(())
        } else {
            Err(errors)
        }
    }
}
