use std::sync::Arc;

use super::ToolError;
use crate::action_provider::AiActionProvider;
use crate::models::action::RecordInterestParams;
use crate::models::tool_output::RecordInterestArgs;
use rig::tool::{Tool, ToolContext, ToolExecutionError};
use serde_json::{json, Value};
use uuid::Uuid;

pub struct RecordInterestTool<A: AiActionProvider> {
    action: Arc<A>,
}

impl<A: AiActionProvider> RecordInterestTool<A> {
    pub fn new(action: Arc<A>) -> Self {
        Self { action }
    }
}

impl<A: AiActionProvider> Tool for RecordInterestTool<A> {
    const NAME: &'static str = "record_interest";

    type Error = ToolError;
    type Args = RecordInterestArgs;
    type Output = Value;

    fn description(&self) -> String {
        "Record interest on an account: interest earned on a cash or savings balance, or interest charged on a loan, mortgage, overdraft or credit card. The amount is signed: positive for interest received, negative for interest charged. Resolve account_id via list_accounts and the currency asset_id via search_assets before calling.".to_string()
    }

    fn parameters(&self) -> Value {
        json!({
            "type": "object",
            "properties": {
                "account_id": {
                    "type": "string",
                    "description": "UUID of the account the interest was paid into or charged to. Use list_accounts to discover account IDs."
                },
                "asset_id": {
                    "type": "integer",
                    "description": "ID of the currency the interest is in. Use search_assets to resolve a currency ticker (e.g. 'GBP')."
                },
                "amount": {
                    "type": "number",
                    "description": "The interest amount, never zero. Positive when the account received interest, negative when interest was charged."
                },
                "date": {
                    "type": "string",
                    "description": "Optional. Interest date/time in ISO 8601 format (e.g. '2026-05-11'). Defaults to now."
                }
            },
            "required": ["account_id", "asset_id", "amount"]
        })
    }

    fn map_error(&self, error: Self::Error) -> ToolExecutionError {
        error.into()
    }

    #[tracing::instrument(level = "debug", skip_all, fields(tool = Self::NAME, asset_id = args.asset_id))]
    async fn call(
        &self,
        _context: &mut ToolContext,
        args: Self::Args,
    ) -> std::result::Result<Self::Output, Self::Error> {
        let account_id = args
            .account_id
            .parse::<Uuid>()
            .map_err(|e| ToolError(format!("Invalid account_id: {e}")))?;

        let params = RecordInterestParams {
            account_id,
            asset_id: args.asset_id,
            amount: args.amount,
            date: args.date.filter(|s| !s.is_empty()),
        };

        let result = self
            .action
            .record_interest(params)
            .await
            .map_err(|e| ToolError(e.to_string()))?;
        serde_json::to_value(&result).map_err(Into::into)
    }
}
