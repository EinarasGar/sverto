use std::collections::HashMap;
use std::sync::Mutex;

use super::infra::SharedInfra;
use super::transactions::{evict_transaction_caches, refresh_transactions, TransactionsModule};
use super::{ok_or_err, user_id};
use crate::api::accounts::{extract_account_edit, extract_account_types, extract_accounts};
use crate::api::holdings::extract_account_balances;
use crate::api::properties::{attach_properties, extract_properties, fill_property_figures};
use crate::error::{server_error, ApiError};
use crate::models::{
    AccountDeletionPreview, AccountEditModel, AccountTypeItem, AccountsState, CreateAccountInput,
    UpdateAccountInput,
};
use shared::view_models::accounts::get_account_deletion_preview::GetAccountDeletionPreviewResponseViewModel;

#[uniffi::export(callback_interface)]
pub trait AccountsObserver: Send + Sync {
    fn on_accounts_changed(&self, state: AccountsState);
}

pub struct AccountsModule {
    state: AccountsState,
    observer: Option<Box<dyn AccountsObserver>>,
}

impl Default for AccountsModule {
    fn default() -> Self {
        Self::new()
    }
}

impl AccountsModule {
    pub fn new() -> Self {
        Self {
            state: AccountsState {
                is_loading: false,
                is_loading_balances: false,
                error: None,
                accounts: vec![],
                total_net_worth: 0.0,
                base_ticker: String::new(),
            },
            observer: None,
        }
    }

    pub fn set_observer(&mut self, observer: Box<dyn AccountsObserver>) {
        self.observer = Some(observer);
        self.notify();
    }

    pub fn clear_observer(&mut self) {
        self.observer = None;
    }

    pub fn clear_state(&mut self) {
        self.state = AccountsState {
            is_loading: false,
            is_loading_balances: false,
            error: None,
            accounts: vec![],
            total_net_worth: 0.0,
            base_ticker: String::new(),
        };
        self.notify();
    }

    fn notify(&self) {
        if let Some(ref obs) = self.observer {
            obs.on_accounts_changed(self.state.clone());
        }
    }
}

pub async fn load_accounts(
    infra: &SharedInfra,
    module: &Mutex<AccountsModule>,
    auth_token: Option<&str>,
) {
    let user_id = match infra.user_id() {
        Some(id) => id,
        None => return,
    };

    // Phase 1: Load accounts list
    {
        let mut m = module.lock().unwrap();
        m.state.is_loading = true;
        m.state.base_ticker = infra.default_asset_ticker().unwrap_or_default();
        m.notify();
    }

    let path = format!("/api/users/{user_id}/accounts");
    let accounts = match infra.get(&path, auth_token).await {
        Ok(resp) => match extract_accounts(&resp.body) {
            Ok(items) => items,
            Err(e) => {
                let mut m = module.lock().unwrap();
                m.state.error = Some(e);
                m.state.is_loading = false;
                m.notify();
                return;
            }
        },
        Err(e) => {
            let mut m = module.lock().unwrap();
            m.state.error = Some(e.to_string());
            m.state.is_loading = false;
            m.notify();
            return;
        }
    };

    // A failed properties call degrades to plain accounts: linked loans show as ordinary rows.
    let mut accounts = accounts;
    let properties_path = format!("/api/users/{user_id}/properties");
    if let Some(properties) = infra
        .get(&properties_path, auth_token)
        .await
        .ok()
        .and_then(|resp| extract_properties(&resp.body).ok())
    {
        attach_properties(&mut accounts, properties);
    }

    // Emit accounts with balance=None, start loading balances
    {
        let mut m = module.lock().unwrap();
        m.state.accounts = accounts.clone();
        m.state.error = None;
        m.state.is_loading = false;
        m.state.is_loading_balances = true;
        m.notify();
    }

    // Phase 2: one holdings call gives every account's full (unscaled) balance.
    let holdings_path =
        format!("/api/users/{user_id}/portfolio/holdings?apply_ownership_share=false");
    let balances = infra
        .get(&holdings_path, auth_token)
        .await
        .ok()
        .and_then(|resp| extract_account_balances(&resp.body).ok());

    let mut updated_accounts = accounts;
    if let Some(balances) = balances {
        for account in updated_accounts.iter_mut() {
            account.balance = Some(balances.get(&account.id).copied().unwrap_or(0.0));
        }
        fill_property_figures(&mut updated_accounts);
    }

    // Emit final state
    {
        let mut m = module.lock().unwrap();
        m.state.accounts = updated_accounts;
        m.state.is_loading_balances = false;
        m.state.base_ticker = infra.default_asset_ticker().unwrap_or_default();
        m.notify();
    }
}

pub(crate) async fn account_names(
    infra: &SharedInfra,
    auth_token: Option<&str>,
) -> Result<HashMap<String, String>, ApiError> {
    let uid = user_id(infra)?;
    let resp = infra
        .get(&format!("/api/users/{uid}/accounts"), auth_token)
        .await?;
    ok_or_err(resp.status, &resp.body)?;
    let accounts = extract_accounts(&resp.body).map_err(|e| ApiError::Parse { reason: e })?;
    Ok(accounts.into_iter().map(|a| (a.id, a.name)).collect())
}

pub async fn refresh_accounts(
    infra: &SharedInfra,
    module: &Mutex<AccountsModule>,
    auth_token: Option<&str>,
) {
    let user_id = match infra.user_id() {
        Some(id) => id,
        None => return,
    };

    infra.evict_memory_cache_prefix(&format!("/api/users/{}/accounts", user_id));
    infra.evict_memory_cache_prefix(&format!("/api/users/{}/properties", user_id));
    infra.evict_memory_cache_prefix(&format!("/api/users/{}/portfolio/holdings", user_id));
    load_accounts(infra, module, auth_token).await;
}

pub async fn create_account(
    infra: &SharedInfra,
    module: &Mutex<AccountsModule>,
    input: CreateAccountInput,
    auth_token: Option<&str>,
) -> Result<(), ApiError> {
    let user_id = infra.user_id().ok_or_else(|| ApiError::Parse {
        reason: "no user_id".into(),
    })?;

    let body = serde_json::json!({
        "name": input.name,
        "account_type": input.account_type_id,
        "liquidity_type": input.liquidity_type_id,
        "ownership_share": input.ownership_share,
        "identifiers": input.identifiers,
    })
    .to_string();

    let path = format!("/api/users/{user_id}/accounts");
    let resp = infra.post(&path, &body, auth_token).await?;

    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }

    // Reuse the standard refresh path: evict the accounts caches and reload observer state.
    refresh_accounts(infra, module, auth_token).await;

    Ok(())
}

pub async fn get_account_types(
    infra: &SharedInfra,
    auth_token: Option<&str>,
) -> Result<Vec<AccountTypeItem>, ApiError> {
    let resp = infra.get("/api/accounts/types", auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }
    extract_account_types(&resp.body).map_err(|e| ApiError::Parse { reason: e })
}

pub async fn update_account(
    infra: &SharedInfra,
    module: &Mutex<AccountsModule>,
    account_id: &str,
    input: UpdateAccountInput,
    auth_token: Option<&str>,
) -> Result<(), ApiError> {
    let user_id = infra.user_id().ok_or_else(|| ApiError::Parse {
        reason: "no user_id".into(),
    })?;

    let body = serde_json::json!({
        "name": input.name,
        "account_type": input.account_type_id,
        "liquidity_type": input.liquidity_type_id,
        "ownership_share": input.ownership_share,
        "identifiers": input.identifiers,
    })
    .to_string();

    let path = format!("/api/users/{user_id}/accounts/{account_id}");
    let resp = infra.put(&path, &body, auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }

    refresh_accounts(infra, module, auth_token).await;
    Ok(())
}

pub async fn delete_account(
    infra: &SharedInfra,
    module: &Mutex<AccountsModule>,
    transactions: &Mutex<TransactionsModule>,
    account_id: &str,
    auth_token: Option<&str>,
) -> Result<(), ApiError> {
    let user_id = infra.user_id().ok_or_else(|| ApiError::Parse {
        reason: "no user_id".into(),
    })?;

    let path = format!("/api/users/{user_id}/accounts/{account_id}");
    let resp = infra.delete(&path, auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }

    evict_transaction_caches(infra, &user_id);
    infra.evict_memory_cache_prefix(&format!("/api/users/{user_id}/connectors"));
    refresh_transactions(infra, transactions, auth_token).await;
    refresh_accounts(infra, module, auth_token).await;
    Ok(())
}

pub async fn set_account_hidden(
    infra: &SharedInfra,
    module: &Mutex<AccountsModule>,
    account_id: &str,
    hidden: bool,
    auth_token: Option<&str>,
) -> Result<(), ApiError> {
    let user_id = user_id(infra)?;
    let path = format!("/api/users/{user_id}/accounts/{account_id}/hidden");
    let body = serde_json::json!({ "hidden": hidden }).to_string();
    let resp = infra.put(&path, &body, auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }

    refresh_accounts(infra, module, auth_token).await;
    Ok(())
}

pub async fn get_account_deletion_preview(
    infra: &SharedInfra,
    account_id: &str,
    auth_token: Option<&str>,
) -> Result<AccountDeletionPreview, ApiError> {
    let user_id = user_id(infra)?;
    let path = format!("/api/users/{user_id}/accounts/{account_id}/deletion-preview");
    infra.evict_memory_cache_prefix(&path);
    let resp = infra.get(&path, auth_token).await?;
    ok_or_err(resp.status, &resp.body)?;
    let preview: GetAccountDeletionPreviewResponseViewModel = serde_json::from_str(&resp.body)
        .map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;
    let count = |n: usize| u32::try_from(n).unwrap_or(u32::MAX);
    Ok(AccountDeletionPreview {
        erased_transactions: count(preview.erased_transactions),
        replaced_transactions: count(preview.replaced_transactions),
        repriced_transfers: count(preview.repriced_transfers),
        deletes_property: preview.deletes_property,
    })
}

pub async fn get_account(
    infra: &SharedInfra,
    account_id: &str,
    auth_token: Option<&str>,
) -> Result<AccountEditModel, ApiError> {
    let user_id = infra.user_id().ok_or_else(|| ApiError::Parse {
        reason: "no user_id".into(),
    })?;

    let path = format!("/api/users/{user_id}/accounts/{account_id}");
    let resp = infra.get(&path, auth_token).await?;
    if resp.status >= 400 {
        return Err(server_error(resp.status, &resp.body));
    }
    let mut account =
        extract_account_edit(account_id, &resp.body).map_err(|e| ApiError::Parse { reason: e })?;

    // The flag only locks the type picker, so a failed properties call must not block editing.
    account.belongs_to_property = infra
        .get(&format!("/api/users/{user_id}/properties"), auth_token)
        .await
        .ok()
        .and_then(|resp| extract_properties(&resp.body).ok())
        .is_some_and(|properties| {
            properties.iter().any(|(property_account_id, property)| {
                property_account_id == account_id
                    || property.loan_account_ids.iter().any(|id| id == account_id)
            })
        });
    Ok(account)
}
