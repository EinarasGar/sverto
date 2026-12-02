use std::sync::Arc;

use super::ToolError;
use crate::action_provider::AiActionProvider;
use crate::models::action::{CounterpartyEdit, UpdateTransactionParams};
use crate::models::tool_output::UpdateTransactionArgs;
use rig::tool::{Tool, ToolContext, ToolExecutionError};
use serde_json::{json, Value};
use uuid::Uuid;

pub struct UpdateTransactionTool<A: AiActionProvider> {
    action: Arc<A>,
}

impl<A: AiActionProvider> UpdateTransactionTool<A> {
    pub fn new(action: Arc<A>) -> Self {
        Self { action }
    }
}

impl<A: AiActionProvider> Tool for UpdateTransactionTool<A> {
    const NAME: &'static str = "update_transaction";

    type Error = ToolError;
    type Args = UpdateTransactionArgs;
    type Output = Value;

    fn description(&self) -> String {
        "Edit an existing transaction. The date can be changed for ANY transaction type. Description, amount, and category can ONLY be changed on ordinary income/expense (regular) transactions. The counterparty (who the money or asset came from or went to) can ONLY be set or removed on cash or asset transfers in or out. Anything else on other types (trades, transfers, dividends, fees, etc.) is fixed — to change it, delete the transaction and re-record it with the matching tool. Resolve the transaction_id from a prior query_transactions call, and category_id via search_categories.".to_string()
    }

    fn parameters(&self) -> Value {
        json!({
            "type": "object",
            "properties": {
                "transaction_id": {
                    "type": "string",
                    "description": "UUID of the transaction to edit. Obtain it from a prior query_transactions result."
                },
                "date": {
                    "type": "string",
                    "description": "Optional. New date/time in ISO 8601 format (e.g. '2026-05-11'). Allowed for any transaction type."
                },
                "description": {
                    "type": "string",
                    "description": "Optional. New description. Only applies to ordinary income/expense (regular) transactions."
                },
                "amount": {
                    "type": "number",
                    "description": "Optional. New amount. Only applies to ordinary income/expense (regular) transactions."
                },
                "category_id": {
                    "type": "integer",
                    "description": "Optional. New category ID. Only applies to ordinary income/expense (regular) transactions. Use search_categories to resolve."
                },
                "counterparty": {
                    "type": "string",
                    "description": "Optional. The person or organisation the money or asset came from or went to. Only applies to cash_transfer_in, cash_transfer_out, asset_transfer_in and asset_transfer_out. Omit it to leave the counterparty as it is, pass a name to set it, or pass an empty string \"\" to remove it."
                }
            },
            "required": ["transaction_id"]
        })
    }

    fn map_error(&self, error: Self::Error) -> ToolExecutionError {
        error.into()
    }

    #[tracing::instrument(level = "debug", skip_all, fields(tool = Self::NAME))]
    async fn call(
        &self,
        _context: &mut ToolContext,
        args: Self::Args,
    ) -> std::result::Result<Self::Output, Self::Error> {
        let transaction_id = args
            .transaction_id
            .parse::<Uuid>()
            .map_err(|e| ToolError(format!("Invalid transaction_id: {e}")))?;

        let params = UpdateTransactionParams {
            transaction_id,
            date: args.date.filter(|s| !s.is_empty()),
            description: args.description.filter(|s| !s.is_empty()),
            amount: args.amount,
            category_id: args.category_id,
            counterparty: match args.counterparty.as_deref().map(str::trim) {
                None => CounterpartyEdit::Keep,
                Some("") => CounterpartyEdit::Clear,
                Some(name) => CounterpartyEdit::Set(name.to_string()),
            },
        };

        let result = self
            .action
            .update_transaction(params)
            .await
            .map_err(|e| ToolError(e.to_string()))?;
        serde_json::to_value(&result).map_err(Into::into)
    }
}
