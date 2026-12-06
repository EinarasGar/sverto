use std::sync::Mutex;

use super::infra::SharedInfra;
use crate::api::asset_overview::extract_asset_overview;
use crate::models::AssetOverviewState;

#[uniffi::export(callback_interface)]
pub trait AssetOverviewObserver: Send + Sync {
    fn on_asset_overview_changed(&self, state: AssetOverviewState);
}

pub struct AssetOverviewModule {
    state: AssetOverviewState,
    observer: Option<Box<dyn AssetOverviewObserver>>,
    asset_id: i32,
    request_generation: u64,
}

impl Default for AssetOverviewModule {
    fn default() -> Self {
        Self::new()
    }
}

impl AssetOverviewModule {
    pub fn new() -> Self {
        Self {
            state: AssetOverviewState::default(),
            observer: None,
            asset_id: 0,
            request_generation: 0,
        }
    }

    pub fn set_observer(&mut self, observer: Box<dyn AssetOverviewObserver>) {
        self.observer = Some(observer);
        self.notify();
    }

    pub fn clear_observer(&mut self) {
        self.observer = None;
    }

    pub fn clear_state(&mut self) {
        self.request_generation = self.request_generation.wrapping_add(1);
        self.state = AssetOverviewState::default();
        self.asset_id = 0;
        self.notify();
    }

    fn notify(&self) {
        if let Some(ref obs) = self.observer {
            obs.on_asset_overview_changed(self.state.clone());
        }
    }
}

pub async fn load_asset_overview(
    infra: &SharedInfra,
    module: &Mutex<AssetOverviewModule>,
    asset_id: i32,
    auth_token: Option<&str>,
) {
    let user_id = match infra.user_id() {
        Some(id) => id,
        None => return,
    };

    let request_generation = {
        let mut m = module.lock().unwrap();
        m.request_generation = m.request_generation.wrapping_add(1);
        if m.asset_id != asset_id {
            m.state = AssetOverviewState::default();
        }
        m.asset_id = asset_id;
        m.state.is_loading = true;
        m.state.error = None;
        m.state.asset_id = asset_id;
        m.notify();
        m.request_generation
    };

    let overview_path = format!("/api/users/{user_id}/portfolio/assets/{asset_id}/overview");
    let overview_result = infra.get(&overview_path, auth_token).await;

    let mut m = module.lock().unwrap();
    if m.request_generation != request_generation {
        return;
    }
    let mut error: Option<String> = None;

    match overview_result
        .map_err(|e| e.to_string())
        .and_then(|resp| extract_asset_overview(&resp.body))
    {
        Ok(data) => {
            m.state.ticker = data.ticker;
            m.state.name = data.name;
            m.state.units = data.units;
            m.state.value = data.value;
            m.state.cost_basis = data.cost_basis;
            m.state.unrealized_gains = data.unrealized_gains;
            m.state.total_fees = data.total_fees;
            m.state.current_price = data.current_price;
            m.state.lots = data.lots;
        }
        Err(e) => error = Some(e),
    }

    m.state.value_ticker = infra.default_asset_ticker().unwrap_or_default();
    m.state.error = error;
    m.state.is_loading = false;
    m.notify();
}

pub async fn refresh_asset_overview(
    infra: &SharedInfra,
    module: &Mutex<AssetOverviewModule>,
    auth_token: Option<&str>,
) {
    let asset_id = module.lock().unwrap().asset_id;

    if asset_id == 0 {
        return;
    }

    let user_id = match infra.user_id() {
        Some(id) => id,
        None => return,
    };

    infra.evict_memory_cache_prefix(&format!(
        "/api/users/{}/portfolio/assets/{}",
        user_id, asset_id
    ));
    infra.evict_memory_cache_prefix(&format!("/api/assets/{}/", asset_id));

    load_asset_overview(infra, module, asset_id, auth_token).await;
}
