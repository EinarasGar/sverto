use std::sync::Arc;

use super::ToolError;
use crate::action_provider::AiActionProvider;
use crate::models::action::RecordCurrencyExchangeParams;
use crate::models::tool_output::RecordCurrencyExchangeArgs;
use rig::tool::{Tool, ToolContext, ToolExecutionError};
use serde_json::{json, Value};
use uuid::Uuid;

pub struct RecordCurrencyExchangeTool<A: AiActionProvider> {
    action: Arc<A>,
}

impl<A: AiActionProvider> RecordCurrencyExchangeTool<A> {
    pub fn new(action: Arc<A>) -> Self {
        Self { action }
    }
}

impl<A: AiActionProvider> Tool for RecordCurrencyExchangeTool<A> {
    const NAME: &'static str = "record_currency_exchange";

    type Error = ToolError;
    type Args = RecordCurrencyExchangeArgs;
    type Output = Value;

    fn description(&self) -> String {
        "Record money converted from one currency into another (e.g. 100 GBP exchanged for 115 EUR). Both sides are currencies; the money usually stays in one account, but it may arrive in a second account of the user's. For swapping one non-currency asset for another (e.g. BTC for ETH) use record_asset_swap, and for buying or selling an asset against cash use record_asset_trade. Resolve account ids via list_accounts and both currency asset ids via search_assets.".to_string()
    }

    fn parameters(&self) -> Value {
        json!({
            "type": "object",
            "properties": {
                "from_account_id": {
                    "type": "string",
                    "description": "UUID of the account the money was taken from. Use list_accounts to discover account IDs."
                },
                "to_account_id": {
                    "type": "string",
                    "description": "Optional. UUID of the account the converted money arrived in. Omit when it stayed in the same account."
                },
                "from_asset_id": {
                    "type": "integer",
                    "description": "ID of the currency given up. Use search_assets to resolve a currency ticker (e.g. 'GBP')."
                },
                "from_amount": {
                    "type": "number",
                    "description": "Amount of the currency given up (positive)."
                },
                "to_asset_id": {
                    "type": "integer",
                    "description": "ID of the currency received. Use search_assets to resolve a currency ticker (e.g. 'EUR')."
                },
                "to_amount": {
                    "type": "number",
                    "description": "Amount of the currency received (positive)."
                },
                "date": {
                    "type": "string",
                    "description": "Optional. Date/time in ISO 8601 format (e.g. '2026-05-11' or '2026-05-11T14:30:00Z'). Defaults to now."
                }
            },
            "required": ["from_account_id", "from_asset_id", "from_amount", "to_asset_id", "to_amount"]
        })
    }

    fn map_error(&self, error: Self::Error) -> ToolExecutionError {
        error.into()
    }

    #[tracing::instrument(level = "debug", skip_all, fields(tool = Self::NAME, from_asset_id = args.from_asset_id, to_asset_id = args.to_asset_id))]
    async fn call(
        &self,
        _context: &mut ToolContext,
        args: Self::Args,
    ) -> std::result::Result<Self::Output, Self::Error> {
        let from_account_id = args
            .from_account_id
            .parse::<Uuid>()
            .map_err(|e| ToolError(format!("Invalid from_account_id: {e}")))?;
        let to_account_id = match args.to_account_id.filter(|s| !s.is_empty()) {
            Some(id) => id
                .parse::<Uuid>()
                .map_err(|e| ToolError(format!("Invalid to_account_id: {e}")))?,
            None => from_account_id,
        };

        let params = RecordCurrencyExchangeParams {
            from_account_id,
            to_account_id,
            from_asset_id: args.from_asset_id,
            from_amount: args.from_amount,
            to_asset_id: args.to_asset_id,
            to_amount: args.to_amount,
            date: args.date.filter(|s| !s.is_empty()),
        };

        let result = self
            .action
            .record_currency_exchange(params)
            .await
            .map_err(|e| ToolError(e.to_string()))?;
        serde_json::to_value(&result).map_err(Into::into)
    }
}
