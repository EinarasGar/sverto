use std::collections::HashSet;
use std::sync::Arc;

use rig::tool::{ToolContext, ToolSet};

use crate::action_provider::AiActionProvider;
use crate::agents::approval::build_gated_toolset;
use crate::agents::chat::read_tools;
use crate::config::AiConfig;
use crate::data_provider::AiDataProvider;
use crate::models::toolbox::ToolSpec;
use crate::provider::embedding_model;
use crate::tools::group_transactions::GroupTransactionsTool;
use crate::tools::run_script::RunScriptTool;
use crate::tools::{ToolError, ToolMode};

pub const INSTRUCTIONS: &str = r#"Sverto is a personal finance ledger: accounts, transactions, assets and their valuation. These tools read and change the signed-in user's own data.

- Tools take ids, not names. Resolve accounts with list_accounts, categories with search_categories, and assets and currencies with search_assets before calling a tool that needs them.
- Negative quantities are money going out, positive quantities are money coming in. Every amount comes with its unit (a currency code or an asset ticker); never assume a currency.
- The user's default currency is resolved server-side. Pass reference_asset_id, quote_asset_id or currency_asset_id only to report or record in a different currency.
- A listed asset is one listing: its ticker, exchange and currency come back from search_assets (VWRP on LSE in GBP and VWRA on LSE in USD are the same fund, two assets). Search with what the user said and pick the listing that fits; ask when several listings are plausible.
- Balances and net worth: get_holdings. Change over time: get_net_worth_history. Gains, cost basis, dividends and fees: get_portfolio_overview, whose figures are lifetime, not year-to-date.
- Finding transactions: query_transactions. Totals by category, month or account: aggregate_transactions. One transaction's legs and fees: get_transaction_detail. Calculations over many rows: run_script with datasets.
- Write tools change the ledger as soon as they are called; Sverto does not ask the user to confirm, and delete_transaction cannot be undone.
- Choosing a write tool: create_transaction for ordinary spending or income; record_cash_transfer for cash entering or leaving the tracked accounts (a salary is direction "in"); record_transfer between two of the user's own accounts; record_asset_trade for buying or selling an asset against cash; record_asset_swap for one asset exchanged for another; record_currency_exchange for money converted from one currency into another; record_asset_transfer for assets entering or leaving (both take an optional counterparty: who it came from or went to); record_dividend; record_fee; record_interest for interest earned (positive amount) or charged (negative amount); update_asset_valuation for a custom asset's value; update_transaction and delete_transaction for existing transactions. group_transactions bundles existing transactions under one label and moves no money.
- Sverto has no budgets, forecasts, benchmarks or tax analytics.
"#;

pub struct Toolbox {
    tools: ToolSet,
    read_only: HashSet<String>,
}

impl Toolbox {
    /// Without `embedding_config` the search tools match on text only and
    /// nothing is sent to the embedding provider.
    pub fn new<D: AiDataProvider, A: AiActionProvider>(
        embedding_config: Option<&AiConfig>,
        data: Arc<D>,
        actions: Arc<A>,
    ) -> Self {
        let embedding_model = embedding_config.and_then(embedding_model);
        let mut tools = read_tools(&data, embedding_model.as_ref(), ToolMode::Normal);
        tools.add_tool(RunScriptTool::new(read_tools(
            &data,
            embedding_model.as_ref(),
            ToolMode::CodeMode,
        )));
        let read_only = tools.names().map(str::to_string).collect();
        tools.add_tools(build_gated_toolset(actions.clone()).toolset);
        tools.add_tool(GroupTransactionsTool::new(actions));
        Self { tools, read_only }
    }

    pub fn specs(&self) -> Vec<ToolSpec> {
        self.tools
            .tool_definitions()
            .into_iter()
            .map(|definition| ToolSpec {
                name: definition.name.to_string(),
                description: definition.description.clone(),
                parameters: definition.parameters.clone(),
                read_only: self.read_only.contains(definition.name.as_ref()),
            })
            .collect()
    }

    #[tracing::instrument(level = "debug", skip_all, fields(tool = name))]
    pub async fn call(&self, name: &str, args: String) -> Result<String, ToolError> {
        self.tools
            .execute(name, args, &mut ToolContext::new())
            .await
            .into_result()
            .map(|output| output.render())
            .map_err(|error| ToolError(error.model_output().render()))
    }
}
