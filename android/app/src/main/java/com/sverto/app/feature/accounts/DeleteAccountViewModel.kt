package com.sverto.app.feature.accounts

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sverto.app.core.friendlyMessage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import uniffi.sverto_core.AccountDeletionPreview
import uniffi.sverto_core.ApiException
import uniffi.sverto_core.AppStore

sealed interface DeleteAccountUiState {
    data object Loading : DeleteAccountUiState

    data class Failed(
        val message: String,
    ) : DeleteAccountUiState

    data class Ready(
        val name: String,
        val preview: AccountDeletionPreview,
        val deleting: Boolean = false,
        val error: String? = null,
    ) : DeleteAccountUiState
}

class DeleteAccountViewModel(
    private val store: AppStore,
) : ViewModel() {
    private val _state = MutableStateFlow<DeleteAccountUiState>(DeleteAccountUiState.Loading)
    val state: StateFlow<DeleteAccountUiState> = _state.asStateFlow()

    fun load(accountId: String) {
        _state.value = DeleteAccountUiState.Loading
        viewModelScope.launch(Dispatchers.IO) {
            _state.value =
                try {
                    coroutineScope {
                        val account = async { store.getAccount(accountId) }
                        val preview = async { store.getAccountDeletionPreview(accountId) }
                        DeleteAccountUiState.Ready(
                            name = account.await().name,
                            preview = preview.await(),
                        )
                    }
                } catch (e: ApiException) {
                    DeleteAccountUiState.Failed(e.friendlyMessage())
                }
        }
    }

    fun delete(
        accountId: String,
        onDeleted: () -> Unit,
    ) {
        val ready = _state.value as? DeleteAccountUiState.Ready ?: return
        if (ready.deleting) return
        _state.value = ready.copy(deleting = true, error = null)
        viewModelScope.launch {
            try {
                store.deleteAccount(accountId)
                onDeleted()
            } catch (e: ApiException) {
                _state.update {
                    (it as? DeleteAccountUiState.Ready)?.copy(deleting = false, error = e.friendlyMessage()) ?: it
                }
            }
        }
    }
}
