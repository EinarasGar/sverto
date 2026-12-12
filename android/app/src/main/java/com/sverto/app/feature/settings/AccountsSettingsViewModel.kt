package com.sverto.app.feature.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sverto.app.core.friendlyMessage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import uniffi.sverto_core.AccountListItem
import uniffi.sverto_core.ApiException
import uniffi.sverto_core.AppStore

data class AccountsSettingsUiState(
    val accounts: List<AccountListItem>? = null,
    val loadError: String? = null,
)

class AccountsSettingsViewModel(
    private val store: AppStore,
) : ViewModel() {
    private val _state = MutableStateFlow(AccountsSettingsUiState())
    val state: StateFlow<AccountsSettingsUiState> = _state.asStateFlow()

    private val _errors = Channel<String>(Channel.BUFFERED)
    val errors: Flow<String> = _errors.receiveAsFlow()

    private val updating = mutableSetOf<String>()

    fun load() {
        viewModelScope.launch(Dispatchers.IO) {
            try {
                val accounts = store.listSvertoAccounts()
                _state.update { it.copy(accounts = accounts, loadError = null) }
            } catch (e: ApiException) {
                _state.update { it.copy(loadError = e.friendlyMessage()) }
            }
        }
    }

    fun setHidden(
        accountId: String,
        hidden: Boolean,
    ) {
        if (!updating.add(accountId)) return
        setLocalHidden(accountId, hidden)
        viewModelScope.launch(Dispatchers.IO) {
            try {
                store.setAccountHidden(accountId, hidden)
            } catch (e: ApiException) {
                setLocalHidden(accountId, !hidden)
                _errors.send(e.friendlyMessage())
            } finally {
                updating.remove(accountId)
            }
        }
    }

    private fun setLocalHidden(
        accountId: String,
        hidden: Boolean,
    ) {
        _state.update { state ->
            state.copy(accounts = state.accounts?.map { if (it.id == accountId) it.copy(hidden = hidden) else it })
        }
    }
}
