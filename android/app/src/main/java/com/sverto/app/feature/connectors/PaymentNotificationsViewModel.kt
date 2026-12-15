package com.sverto.app.feature.connectors

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sverto.app.core.ai.CategorySuggester
import com.sverto.app.core.ai.OnDeviceModelState
import com.sverto.app.core.friendlyMessage
import com.sverto.app.core.notifications.PaymentCapture
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import uniffi.sverto_core.AccountListItem
import uniffi.sverto_core.ApiException
import uniffi.sverto_core.AppStore
import uniffi.sverto_core.NotificationReadingMode
import uniffi.sverto_core.NotificationWriteMode

const val NOTIFICATIONS_PROVIDER = "notifications"

data class PaymentNotificationsUiState(
    val accounts: List<AccountListItem> = emptyList(),
    val aiFeaturesEnabled: Boolean,
    val onDeviceSupported: Boolean,
    val writeMode: NotificationWriteMode? = null,
    val savingSetup: Boolean = false,
    val error: String? = null,
)

class PaymentNotificationsViewModel(
    private val store: AppStore,
    val capture: PaymentCapture,
    val onDeviceAi: CategorySuggester,
) : ViewModel() {
    private val _state =
        MutableStateFlow(
            PaymentNotificationsUiState(
                aiFeaturesEnabled = store.getAiFeaturesEnabled(),
                onDeviceSupported = onDeviceAi.modelState.value != OnDeviceModelState.Unsupported,
            ),
        )
    val state: StateFlow<PaymentNotificationsUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            onDeviceAi.modelState.collect { model ->
                _state.update { it.copy(onDeviceSupported = model != OnDeviceModelState.Unsupported) }
            }
        }
    }

    fun load() {
        capture.refresh()
        _state.update { it.copy(aiFeaturesEnabled = store.getAiFeaturesEnabled()) }
        checkOnDevice()
        viewModelScope.launch {
            try {
                val accounts = store.listSvertoAccounts()
                _state.update { it.copy(accounts = accounts, error = null) }
            } catch (e: ApiException) {
                _state.update { it.copy(error = e.friendlyMessage()) }
            }
        }
        viewModelScope.launch {
            try {
                val writeMode = store.getNotificationWriteMode()
                _state.update { it.copy(writeMode = writeMode) }
            } catch (e: ApiException) {
                _state.update { it.copy(error = e.friendlyMessage()) }
            }
        }
    }

    fun setWriteMode(mode: NotificationWriteMode) {
        val previous = _state.value.writeMode
        _state.update { it.copy(writeMode = mode, error = null) }
        viewModelScope.launch {
            try {
                store.setNotificationWriteMode(mode)
            } catch (e: ApiException) {
                _state.update { it.copy(writeMode = previous, error = e.friendlyMessage()) }
            }
        }
    }

    fun finishSetup(
        readingMode: NotificationReadingMode,
        writeMode: NotificationWriteMode,
    ) {
        if (_state.value.savingSetup) return
        _state.update { it.copy(savingSetup = true, error = null) }
        viewModelScope.launch {
            try {
                store.setNotificationWriteMode(writeMode)
                _state.update { it.copy(writeMode = writeMode) }
                capture.setReadingMode(readingMode)
                capture.setEnabled(true)
            } catch (e: ApiException) {
                _state.update { it.copy(error = e.friendlyMessage()) }
            } finally {
                _state.update { it.copy(savingSetup = false) }
            }
        }
    }

    fun checkOnDevice(onResult: (Boolean) -> Unit = {}) {
        viewModelScope.launch {
            onResult(onDeviceAi.refreshModelState() != OnDeviceModelState.Unsupported)
        }
    }

    fun disconnect(onDone: () -> Unit) {
        viewModelScope.launch {
            try {
                capture.disconnect()
                _state.update { it.copy(error = null) }
                onDone()
            } catch (e: ApiException) {
                _state.update { it.copy(error = e.friendlyMessage()) }
            }
        }
    }
}
