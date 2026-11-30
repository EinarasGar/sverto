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
import uniffi.sverto_core.ApiException
import uniffi.sverto_core.ApiToken
import uniffi.sverto_core.AppStore

data class ApiTokensUiState(
    val tokens: List<ApiToken>? = null,
    val loading: Boolean = true,
    val newSecret: String? = null,
)

sealed interface ApiTokensEvent {
    data object Saved : ApiTokensEvent

    data class Failed(
        val message: String,
    ) : ApiTokensEvent
}

class ApiTokensViewModel(
    private val store: AppStore,
) : ViewModel() {
    private val _state = MutableStateFlow(ApiTokensUiState())
    val state: StateFlow<ApiTokensUiState> = _state.asStateFlow()

    private val _events = Channel<ApiTokensEvent>(Channel.BUFFERED)
    val events: Flow<ApiTokensEvent> = _events.receiveAsFlow()

    init {
        viewModelScope.launch(Dispatchers.IO) {
            try {
                val tokens = store.listApiTokens()
                _state.update { it.copy(tokens = tokens) }
            } catch (e: ApiException) {
                _events.send(ApiTokensEvent.Failed(e.friendlyMessage()))
            } finally {
                _state.update { it.copy(loading = false) }
            }
        }
    }

    fun create(name: String) {
        viewModelScope.launch(Dispatchers.IO) {
            try {
                val created = store.createApiToken(name)
                _state.update {
                    it.copy(
                        tokens = listOf(created.token) + it.tokens.orEmpty(),
                        newSecret = created.secret,
                    )
                }
                _events.send(ApiTokensEvent.Saved)
            } catch (e: ApiException) {
                _events.send(ApiTokensEvent.Failed(e.friendlyMessage()))
            }
        }
    }

    fun revoke(tokenId: String) {
        viewModelScope.launch(Dispatchers.IO) {
            try {
                store.deleteApiToken(tokenId)
                _state.update { state -> state.copy(tokens = state.tokens?.filterNot { it.id == tokenId }) }
                _events.send(ApiTokensEvent.Saved)
            } catch (e: ApiException) {
                _events.send(ApiTokensEvent.Failed(e.friendlyMessage()))
            }
        }
    }

    fun dismissSecret() {
        _state.update { it.copy(newSecret = null) }
    }
}
