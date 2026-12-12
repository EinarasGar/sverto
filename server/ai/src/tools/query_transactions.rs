use std::sync::Arc;

use super::{ToolError, ToolMode};
use crate::data_provider::AiDataProvider;
use crate::embedding::{embed_search_query, EmbeddingModel};
use crate::models::tool_output::QueryTransactionsArgs;
use crate::models::transactions::QueryTransactionsParams;
use rig::tool::{Tool, ToolContext, ToolExecutionError};
use serde_json::{json, Value};
use uuid::Uuid;

const NORMAL_LIMIT: i64 = 50;
const NORMAL_MAX: i64 = 200;
const CODE_MODE_SEMANTIC_LIMIT: i64 = 1000;
const CODE_MODE_BROWSE_LIMIT: i64 = 50_000;
const CODE_MODE_MAX: i64 = 50_000;

pub struct QueryTransactionsTool<D: AiDataProvider> {
    data: Arc<D>,
    embedding_model: Option<EmbeddingModel>,
    mode: ToolMode,
}

impl<D: AiDataProvider> QueryTransactionsTool<D> {
    pub fn new(data: Arc<D>, embedding_model: EmbeddingModel) -> Self {
        Self::with_mode(data, Some(embedding_model), ToolMode::Normal)
    }

    pub fn with_mode(
        data: Arc<D>,
        embedding_model: Option<EmbeddingModel>,
        mode: ToolMode,
    ) -> Self {
        Self {
            data,
            embedding_model,
            mode,
        }
    }
}

impl<D: AiDataProvider> Tool for QueryTransactionsTool<D> {
    const NAME: &'static str = "query_transactions";

    type Error = ToolError;
    type Args = QueryTransactionsArgs;
    type Output = Value;

    fn description(&self) -> String {
        match self.mode {
            ToolMode::Normal => "Find and browse the user's transactions. Provide `query` to search by meaning OR merchant/keyword (e.g. 'eating out', 'tesco', 'that dentist charge'); a keyword also matches the person or organisation a transfer came from or went to (e.g. 'Jane'); omit it to browse most-recent-first. Optionally filter by account_id, transaction_types (names like 'regular','asset_purchase','cash_dividend','asset_balance_transfer'), and date_from/date_to. Each row gives the amount together with its unit (currency code or asset ticker — never a bare number), a transaction_id, and for transfers in or out the counterparty when one is recorded. At most 50 rows are returned; when more match (has_more=true) the result carries a note — use run_script with a query_transactions dataset to total, deduplicate, or otherwise analyze the full set instead of paging. For grouped totals (e.g. spending by category) use aggregate_transactions; to expand one row's full legs and fees use get_transaction_detail with its transaction_id.".to_string(),
            ToolMode::CodeMode => "The user's transactions matching optional filters, as a flat array. args {query?, account_id?, transaction_types?, date_from?, date_to?, limit?} — omit query to load the full set in the range (most-recent-first); pass query to load the most relevant matches. If more rows match than can be returned, the call errors asking you to narrow the range/filters, so scope with date_from/date_to. Each row: {transaction_id, date, transaction_type, description, counterparty? (who a transfer in/out came from or went to), amount (number, negative = spending/outflow), unit (currency code or asset ticker), account}.".to_string(),
        }
    }

    fn parameters(&self) -> Value {
        match self.mode {
            ToolMode::Normal => json!({
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Optional keyword or natural-language phrase to search descriptions by text and meaning. Omit to browse chronologically. Note: meaning-search only matches transactions that have a description (ordinary income/expense and groups); keyword search also matches transfer counterparties."},
                    "account_id": {"type": "string", "description": "Optional account UUID to restrict to (from list_accounts)."},
                    "transaction_types": {"type": "array", "items": {"type": "string"}, "description": "Optional list of transaction-type names to include: regular, asset_purchase, asset_sale, cash_dividend, asset_dividend, account_fees, cash_transfer_in, cash_transfer_out, asset_transfer_in, asset_transfer_out, asset_trade, asset_balance_transfer, cash_balance_transfer, interest, currency_exchange."},
                    "date_from": {"type": "string", "description": "Optional start date (YYYY-MM-DD or RFC3339)."},
                    "date_to": {"type": "string", "description": "Optional end date (YYYY-MM-DD or RFC3339); inclusive."},
                    "limit": {"type": "integer", "description": "Max rows to return (default 50)."},
                    "cursor": {"type": "string", "description": "Pass next_cursor from a previous browse call to fetch the next page (browse only, i.e. when no query)."}
                },
                "required": []
            }),
            ToolMode::CodeMode => json!({
                "type": "object",
                "properties": {
                    "query": {"type": "string"},
                    "account_id": {"type": "string"},
                    "transaction_types": {"type": "array", "items": {"type": "string"}},
                    "date_from": {"type": "string"},
                    "date_to": {"type": "string"},
                    "limit": {"type": "integer"}
                }
            }),
        }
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
        let account_id = match &args.account_id {
            Some(s) => Some(
                s.parse::<Uuid>()
                    .map_err(|e| ToolError(format!("Invalid account_id: {e}")))?,
            ),
            None => None,
        };
        let cursor = match &args.cursor {
            Some(s) => Some(
                s.parse::<Uuid>()
                    .map_err(|e| ToolError(format!("Invalid cursor: {e}")))?,
            ),
            None => None,
        };

        let query = args.query.filter(|q| !q.trim().is_empty());
        let query_vector = match &query {
            Some(q) => embed_search_query(self.embedding_model.as_ref(), q).await,
            None => None,
        };

        let limit = match self.mode {
            ToolMode::Normal => args.limit.unwrap_or(NORMAL_LIMIT).clamp(1, NORMAL_MAX),
            ToolMode::CodeMode => {
                let default = if query.is_some() {
                    CODE_MODE_SEMANTIC_LIMIT
                } else {
                    CODE_MODE_BROWSE_LIMIT
                };
                args.limit.unwrap_or(default).clamp(1, CODE_MODE_MAX)
            }
        };

        let params = QueryTransactionsParams {
            query,
            account_id,
            transaction_types: args.transaction_types,
            date_from: args.date_from,
            date_to: args.date_to,
            limit,
            cursor,
        };

        let mut result = self
            .data
            .query_transactions(params, query_vector)
            .await
            .map_err(|e| ToolError(e.to_string()))?;

        match self.mode {
            ToolMode::CodeMode => {
                if result.has_more {
                    return Err(ToolError(format!(
                        "query_transactions matched more rows than the {limit}-row dataset limit; narrow date_from/date_to or add filters so the full set fits, then retry."
                    )));
                }
                serde_json::to_value(&result.transactions).map_err(Into::into)
            }
            ToolMode::Normal => {
                if result.has_more {
                    result.note = Some("This is a partial list; more transactions match these filters. To total, deduplicate, or otherwise analyze ALL matching transactions, call run_script with a dataset {\"name\": \"txns\", \"tool\": \"query_transactions\", \"args\": { ...the same query and filters... }} rather than paging through this list.".to_string());
                }
                serde_json::to_value(&result).map_err(Into::into)
            }
        }
    }
}
