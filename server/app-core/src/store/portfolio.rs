use std::collections::HashSet;
use std::sync::Mutex;

use rusqlite::Connection;
use shared::view_models::portfolio::get_networth_history::GetNetWorthHistoryResponseViewModel;
use shared::view_models::properties::get_properties::GetPropertiesResponseViewModel;
use uuid::Uuid;

use super::infra::SharedInfra;
use crate::api::accounts::extract_accounts;
use crate::api::holdings::extract_holdings;
use crate::models::{ChartPeriodData, ChartPoint, PortfolioState};

const RANGES: &[&str] = &["1d", "1w", "1m", "3m", "6m", "1y", "all"];
const LABELS: &[&str] = &["1D", "1W", "1M", "3M", "6M", "1Y", "ALL"];

#[uniffi::export(callback_interface)]
pub trait PortfolioObserver: Send + Sync {
    fn on_portfolio_changed(&self, state: PortfolioState);
}

pub struct PortfolioModule {
    state: PortfolioState,
    observer: Option<Box<dyn PortfolioObserver>>,
    hidden: HashSet<Uuid>,
    excluded: Vec<Uuid>,
    holdings_body: Option<String>,
    properties_body: Option<String>,
    accounts_body: Option<String>,
}

impl Default for PortfolioModule {
    fn default() -> Self {
        Self::new()
    }
}

impl PortfolioModule {
    pub fn new() -> Self {
        Self {
            state: PortfolioState {
                is_loading: false,
                error: None,
                holdings: vec![],
                liabilities: vec![],
                holdings_total: 0.0,
                liabilities_total: 0.0,
                chart_data: vec![],
                base_ticker: String::new(),
                chart_unavailable: false,
                filter_groups: vec![],
                hidden_count: 0,
                has_saved_filter: false,
            },
            observer: None,
            hidden: HashSet::new(),
            excluded: vec![],
            holdings_body: None,
            properties_body: None,
            accounts_body: None,
        }
    }

    pub fn set_observer(&mut self, observer: Box<dyn PortfolioObserver>) {
        self.observer = Some(observer);
        self.notify();
    }

    pub fn clear_observer(&mut self) {
        self.observer = None;
    }

    pub fn clear_state(&mut self) {
        *self = Self {
            observer: self.observer.take(),
            ..Self::new()
        };
        self.notify();
    }

    /// A missing or unparseable properties/accounts body keeps the previous one, so a failed
    /// request never drops the property-to-loan mapping.
    fn apply_bodies(
        &mut self,
        infra: &SharedInfra,
        user_id: &str,
        holdings_body: Option<String>,
        properties_body: Option<String>,
        accounts_body: Option<String>,
    ) -> bool {
        if let Some(body) = properties_body
            .filter(|body| serde_json::from_str::<GetPropertiesResponseViewModel>(body).is_ok())
        {
            self.properties_body = Some(body);
        }
        if let Some(body) = accounts_body.filter(|body| extract_accounts(body).is_ok()) {
            self.accounts_body = Some(body);
        }
        let Some((body, holdings)) = holdings_body.and_then(|body| {
            let holdings = extract_holdings(
                &body,
                self.properties_body.as_deref(),
                self.accounts_body.as_deref(),
                &self.hidden,
            )
            .ok()?;
            Some((body, holdings))
        }) else {
            return false;
        };
        self.holdings_body = Some(body);
        self.state.holdings_total = holdings
            .holdings
            .iter()
            .filter(|h| !h.hidden)
            .map(|h| h.value)
            .sum();
        self.state.liabilities_total = holdings
            .liabilities
            .iter()
            .filter(|l| !l.hidden)
            .map(|l| l.value)
            .sum();
        self.state.hidden_count = holdings
            .filter_groups
            .iter()
            .flat_map(|g| &g.rows)
            .filter(|r| r.hidden)
            .count() as u32;
        self.state.has_saved_filter = !self.hidden.is_empty();
        self.state.holdings = holdings.holdings;
        self.state.liabilities = holdings.liabilities;
        self.state.filter_groups = holdings.filter_groups;
        if holdings.excluded_account_ids != self.excluded {
            self.state.chart_data =
                cached_chart(infra, user_id, &holdings.excluded_account_ids).unwrap_or_default();
            self.state.chart_unavailable = false;
            self.excluded = holdings.excluded_account_ids;
        }
        true
    }

    fn resplit(&mut self, infra: &SharedInfra) {
        let Some(user_id) = infra.user_id() else {
            return;
        };
        let body = self.holdings_body.take();
        self.apply_bodies(infra, &user_id, body, None, None);
        self.notify();
    }

    /// Drops history fetched for another user or another exclusion set.
    fn publish_chart(
        &mut self,
        infra: &SharedInfra,
        user_id: &str,
        excluded: &[Uuid],
        chart: Result<Vec<ChartPeriodData>, String>,
    ) {
        if infra.user_id().as_deref() != Some(user_id) || self.excluded != excluded {
            return;
        }
        match chart {
            Ok(chart_data) => {
                self.state.chart_data = chart_data;
                self.state.chart_unavailable = false;
            }
            Err(_) => self.state.chart_unavailable = self.state.chart_data.is_empty(),
        }
    }

    fn notify(&self) {
        if let Some(ref obs) = self.observer {
            obs.on_portfolio_changed(self.state.clone());
        }
    }
}

fn open_hidden_accounts(infra: &SharedInfra) -> Connection {
    let conn = Connection::open(&infra.db_path).expect("failed to open db for portfolio filter");
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS portfolio_hidden_accounts (
            account_id TEXT PRIMARY KEY
        );",
    )
    .expect("failed to create portfolio_hidden_accounts table");
    conn
}

fn load_hidden_accounts(infra: &SharedInfra) -> HashSet<Uuid> {
    let conn = open_hidden_accounts(infra);
    let Ok(mut stmt) = conn.prepare("SELECT account_id FROM portfolio_hidden_accounts") else {
        return HashSet::new();
    };
    stmt.query_map([], |row| row.get::<_, String>(0))
        .map(|rows| {
            rows.filter_map(|id| Uuid::parse_str(&id.ok()?).ok())
                .collect()
        })
        .unwrap_or_default()
}

pub fn clear_hidden_accounts(infra: &SharedInfra) {
    if let Err(e) = open_hidden_accounts(infra).execute("DELETE FROM portfolio_hidden_accounts", [])
    {
        tracing::warn!("Portfolio: clearing hidden accounts failed: {e}");
    }
}

fn history_path(user_id: &str, range: &str, excluded: &[Uuid]) -> String {
    let mut path = format!("/api/users/{user_id}/portfolio/history?range={range}");
    for id in excluded {
        path.push_str(&format!("&exclude_account_id={id}"));
    }
    path
}

fn chart_period(label: &str, body: &str) -> Result<ChartPeriodData, String> {
    let resp = serde_json::from_str::<GetNetWorthHistoryResponseViewModel>(body)
        .map_err(|e| e.to_string())?;
    Ok(ChartPeriodData {
        period: label.to_string(),
        points: resp
            .sums
            .into_iter()
            .map(|p| ChartPoint {
                timestamp: p.date,
                value: p.rate,
            })
            .collect(),
    })
}

/// All periods or none: clients would draw a missing period as zero.
fn cached_chart(
    infra: &SharedInfra,
    user_id: &str,
    excluded: &[Uuid],
) -> Option<Vec<ChartPeriodData>> {
    let base_url = infra.base_url();
    RANGES
        .iter()
        .zip(LABELS)
        .map(|(range, label)| {
            let body = infra.persistent_cache.get(&format!(
                "{base_url}{}",
                history_path(user_id, range, excluded)
            ))?;
            chart_period(label, &body).ok()
        })
        .collect()
}

async fn fetch_history(
    infra: &SharedInfra,
    user_id: &str,
    excluded: &[Uuid],
    auth_token: Option<&str>,
) -> Result<Vec<ChartPeriodData>, String> {
    let paths: Vec<String> = RANGES
        .iter()
        .map(|range| history_path(user_id, range, excluded))
        .collect();
    let results =
        futures_util::future::join_all(paths.iter().map(|path| infra.get(path, auth_token))).await;
    LABELS
        .iter()
        .zip(results)
        .map(|(label, result)| {
            result
                .map_err(|e| e.to_string())
                .and_then(|resp| chart_period(label, &resp.body))
        })
        .collect()
}

pub async fn load_portfolio(
    infra: &SharedInfra,
    module: &Mutex<PortfolioModule>,
    auth_token: Option<&str>,
) {
    let user_id = match infra.user_id() {
        Some(id) => id,
        None => return,
    };

    let base_url = infra.base_url();
    let cached = |path: String| infra.persistent_cache.get(&format!("{base_url}{path}"));

    let had_cached = {
        let mut m = module.lock().unwrap();
        m.hidden = load_hidden_accounts(infra);
        let had_cached = m.apply_bodies(
            infra,
            &user_id,
            cached(format!("/api/users/{user_id}/portfolio/holdings")),
            cached(format!("/api/users/{user_id}/properties")),
            cached(format!("/api/users/{user_id}/accounts")),
        );
        if m.state.chart_data.is_empty() {
            if let Some(chart_data) = cached_chart(infra, &user_id, &m.excluded) {
                m.state.chart_data = chart_data;
                m.state.chart_unavailable = false;
            }
        }
        m.state.is_loading = true;
        m.state.error = None;
        m.state.base_ticker = infra.default_asset_ticker().unwrap_or_default();
        m.notify();
        had_cached
    };

    fetch_fresh(infra, module, &user_id, auth_token, had_cached).await;
}

pub async fn refresh_portfolio(
    infra: &SharedInfra,
    module: &Mutex<PortfolioModule>,
    auth_token: Option<&str>,
) {
    let user_id = match infra.user_id() {
        Some(id) => id,
        None => return,
    };

    infra.evict_memory_cache_prefix(&format!("/api/users/{}/portfolio", user_id));
    infra.evict_memory_cache_prefix(&format!("/api/users/{}/properties", user_id));
    infra.evict_memory_cache_prefix(&format!("/api/users/{}/accounts", user_id));

    {
        let mut m = module.lock().unwrap();
        m.state.is_loading = true;
        m.state.error = None;
        m.notify();
    }

    fetch_fresh(infra, module, &user_id, auth_token, true).await;
}

pub fn set_accounts_hidden(
    infra: &SharedInfra,
    module: &Mutex<PortfolioModule>,
    account_ids: &[String],
    hidden: bool,
) {
    let ids: Vec<Uuid> = account_ids
        .iter()
        .filter_map(|id| Uuid::parse_str(id).ok())
        .collect();
    let mut m = module.lock().unwrap();

    let mut conn = open_hidden_accounts(infra);
    let saved = conn.transaction().and_then(|tx| {
        for id in &ids {
            let sql = if hidden {
                "INSERT OR IGNORE INTO portfolio_hidden_accounts (account_id) VALUES (?1)"
            } else {
                "DELETE FROM portfolio_hidden_accounts WHERE account_id = ?1"
            };
            tx.execute(sql, [id.to_string()])?;
        }
        tx.commit()
    });
    if let Err(e) = saved {
        tracing::warn!("Portfolio: saving hidden accounts failed: {e}");
    }

    for id in ids {
        if hidden {
            m.hidden.insert(id);
        } else {
            m.hidden.remove(&id);
        }
    }
    m.resplit(infra);
}

pub fn reset_hidden_accounts(infra: &SharedInfra, module: &Mutex<PortfolioModule>) {
    let mut m = module.lock().unwrap();
    clear_hidden_accounts(infra);
    m.hidden.clear();
    m.resplit(infra);
}

pub async fn load_chart(
    infra: &SharedInfra,
    module: &Mutex<PortfolioModule>,
    auth_token: Option<&str>,
) {
    let Some(user_id) = infra.user_id() else {
        return;
    };
    let excluded = module.lock().unwrap().excluded.clone();
    let chart = fetch_history(infra, &user_id, &excluded, auth_token).await;
    let mut m = module.lock().unwrap();
    m.publish_chart(infra, &user_id, &excluded, chart);
    m.notify();
}

async fn fetch_fresh(
    infra: &SharedInfra,
    module: &Mutex<PortfolioModule>,
    user_id: &str,
    auth_token: Option<&str>,
    had_cached: bool,
) {
    let excluded = module.lock().unwrap().excluded.clone();
    let holdings_path = format!("/api/users/{user_id}/portfolio/holdings");
    let properties_path = format!("/api/users/{user_id}/properties");
    let accounts_path = format!("/api/users/{user_id}/accounts");
    let (holdings_result, properties_result, accounts_result, chart) = tokio::join!(
        infra.get(&holdings_path, auth_token),
        infra.get(&properties_path, auth_token),
        infra.get(&accounts_path, auth_token),
        fetch_history(infra, user_id, &excluded, auth_token),
    );

    let excluded_changed = {
        let mut m = module.lock().unwrap();
        if infra.user_id().as_deref() != Some(user_id) {
            return;
        }
        let applied = m.apply_bodies(
            infra,
            user_id,
            holdings_result.ok().map(|resp| resp.body),
            properties_result.ok().map(|resp| resp.body),
            accounts_result.ok().map(|resp| resp.body),
        );
        m.state.error = if applied {
            None
        } else if had_cached {
            chart
                .as_ref()
                .err()
                .cloned()
                .or(Some("Failed to load portfolio".to_string()))
        } else {
            Some("Failed to load portfolio".to_string())
        };
        let excluded_changed = m.excluded != excluded;
        m.publish_chart(infra, user_id, &excluded, chart);
        m.state.base_ticker = infra.default_asset_ticker().unwrap_or_default();
        m.state.is_loading = false;
        m.notify();
        excluded_changed
    };

    if excluded_changed {
        load_chart(infra, module, auth_token).await;
    }
}
