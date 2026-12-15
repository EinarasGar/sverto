package com.sverto.app.core.notifications

import android.content.ComponentName
import android.content.Context
import android.os.Process
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import com.sverto.app.SvertoApp
import com.sverto.app.core.ai.CategorySuggester
import com.sverto.app.core.ai.OnDeviceAiConsent
import com.sverto.app.core.ai.OnDeviceModelState
import com.sverto.app.core.ai.PaymentNotificationAnswer
import com.sverto.app.core.ai.StructuredReply
import com.sverto.app.core.ai.buildPaymentNotificationPrompt
import com.sverto.app.core.ai.parsePaymentNotificationReply
import com.sverto.app.core.ai.readingOf
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import uniffi.sverto_core.AccountListItem
import uniffi.sverto_core.ApiException
import uniffi.sverto_core.CategoryItem
import uniffi.sverto_core.NotificationCapture
import uniffi.sverto_core.NotificationCaptureInput
import uniffi.sverto_core.NotificationCaptureState
import uniffi.sverto_core.NotificationReadingMode
import uniffi.sverto_core.NotificationUploadResult
import uniffi.sverto_core.OnDeviceNotificationReading
import uniffi.sverto_core.WatchedNotificationApp
import java.security.MessageDigest

private const val TAG = "PaymentCapture"
private const val MILLIS_PER_SECOND = 1000

data class PaymentCaptureState(
    val enabled: Boolean = false,
    val readingMode: NotificationReadingMode = NotificationReadingMode.SERVER,
    val watchedApps: List<WatchedNotificationApp> = emptyList(),
    val hasNotificationAccess: Boolean = false,
    val unread: Int = 0,
    val waitingToUpload: Int = 0,
    val readingOnDevice: Int = 0,
    val pending: Int = 0,
    val needsAccount: List<NotificationCapture> = emptyList(),
    val recent: List<NotificationCapture> = emptyList(),
)

class PaymentCapture(
    private val app: SvertoApp,
) : DefaultLifecycleObserver {
    private val store get() = app.appStore

    @OptIn(ExperimentalCoroutinesApi::class)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO.limitedParallelism(1))
    private val _state = MutableStateFlow(PaymentCaptureState())
    val state: StateFlow<PaymentCaptureState> = _state.asStateFlow()

    @Volatile private var readJob: Job? = null

    init {
        val nano = app.categorySuggester
        scope.launch {
            nano.modelState.collect { if (it == OnDeviceModelState.Ready) readOnDevice() }
        }
        scope.launch {
            combine(nano.settings, nano.modelState) { settings, model ->
                settings.consent == OnDeviceAiConsent.DISABLED || model == OnDeviceModelState.Unsupported
            }.collect { unusable ->
                if (unusable && store.getNotificationCaptureSettings().readingMode == NotificationReadingMode.ON_DEVICE) {
                    store.setNotificationReadingMode(NotificationReadingMode.OFF)
                    reload()
                }
            }
        }
    }

    val listenerComponent: ComponentName get() = ComponentName(app, PaymentNotificationListener::class.java)

    fun hasNotificationAccess(): Boolean = app.packageName in NotificationManagerCompat.getEnabledListenerPackages(app)

    fun refresh() {
        scope.launch { reload() }
    }

    private fun reload() {
        val settings = store.getNotificationCaptureSettings()
        val pending = store.pendingNotificationCaptures()
        val unread = pending.count { it.state == NotificationCaptureState.UNREAD }
        val serverReads = settings.readingMode == NotificationReadingMode.SERVER
        _state.update {
            it.copy(
                enabled = settings.enabled,
                readingMode = settings.readingMode,
                watchedApps = settings.watchedApps,
                hasNotificationAccess = hasNotificationAccess(),
                unread = unread,
                waitingToUpload = pending.size - if (serverReads) 0 else unread,
                pending = pending.size,
                needsAccount = store.unroutedNotificationCaptures(),
                recent = store.recentNotificationCaptures(),
            )
        }
    }

    fun setEnabled(enabled: Boolean) {
        scope.launch {
            store.setNotificationCaptureEnabled(enabled)
            if (enabled) NotificationListenerService.requestRebind(listenerComponent)
            reload()
        }
    }

    fun setReadingMode(mode: NotificationReadingMode) {
        scope.launch {
            store.setNotificationReadingMode(mode)
            reload()
            onAppOpened()
        }
    }

    fun watchApp(
        appId: String,
        appName: String,
    ) {
        scope.launch {
            store.watchNotificationApp(appId, appName)
            reload()
        }
    }

    fun unwatchApp(appId: String) {
        scope.launch {
            store.unwatchNotificationApp(appId)
            reload()
        }
    }

    fun assignAccount(
        captureId: String,
        accountId: String,
    ) {
        scope.launch {
            if (!store.assignNotificationCaptureAccount(captureId, accountId)) return@launch
            reload()
            NotificationUploadWorker.enqueue(app)
        }
    }

    suspend fun disconnect() {
        store.disconnectNotificationCapture()
        refresh()
    }

    /** Called on the listener's single capture thread, so updates of one notification apply in order. */
    fun capture(notification: StatusBarNotification) {
        val settings = store.getNotificationCaptureSettings()
        if (!settings.enabled || settings.readingMode == NotificationReadingMode.OFF) return
        val watched = settings.watchedApps.firstOrNull { it.appId == notification.packageName } ?: return
        val postedAt = notification.postTime / MILLIS_PER_SECOND
        if (postedAt < watched.addedAt || notification.isOngoing || notification.user != Process.myUserHandle()) return
        if (notification.notification.flags and android.app.Notification.FLAG_GROUP_SUMMARY != 0) return
        val extras = notification.notification.extras
        val title = extras.getCharSequence(android.app.Notification.EXTRA_TITLE)?.toString().orEmpty()
        val text =
            (
                extras.getCharSequence(android.app.Notification.EXTRA_BIG_TEXT)
                    ?: extras.getCharSequence(android.app.Notification.EXTRA_TEXT)
            )?.toString().orEmpty()
        if ((title + text).none(Char::isDigit)) return
        val queued =
            store.captureNotification(
                NotificationCaptureInput(
                    id = sha256("${notification.packageName}|${notification.key}|${notification.postTime}"),
                    appId = watched.appId,
                    appName = watched.appName,
                    key = notification.key,
                    postedAt = postedAt,
                    title = title,
                    text = text,
                ),
            )
        if (!queued) return
        reload()
        NotificationUploadWorker.enqueue(app)
        if (isInForeground()) readOnDevice()
    }

    fun onAppOpened() {
        scope.launch {
            store.pruneNotificationCaptures()
            reload()
            if (!_state.value.enabled) return@launch
            NotificationUploadWorker.enqueue(app)
            readOnDevice()
        }
    }

    override fun onStart(owner: LifecycleOwner) {
        if (store.hasUser()) onAppOpened()
    }

    // Interrupted captures stay unread and are read on the next app open.
    override fun onStop(owner: LifecycleOwner) {
        readJob?.cancel()
    }

    fun onUploadFinished(result: NotificationUploadResult) {
        scope.launch {
            reload()
            if (!isInForeground()) return@launch
            when (result) {
                is NotificationUploadResult.Uploaded -> if (result.ledgerChanged) store.refreshTransactions()
                else -> {}
            }
        }
    }

    fun readOnDevice() {
        scope.launch {
            if (readJob?.isActive == true) return@launch
            readJob = launch { readUnreadOnDevice() }
        }
    }

    private suspend fun readUnreadOnDevice() {
        val settings = store.getNotificationCaptureSettings()
        val onDevice = settings.readingMode == NotificationReadingMode.ON_DEVICE
        if (!settings.enabled || !onDevice || !isInForeground()) return
        val nano = app.categorySuggester
        if (nano.settings.first { it.consent != OnDeviceAiConsent.LOADING }.consent != OnDeviceAiConsent.ENABLED) return
        if (!nano.isAvailable()) return
        val accounts = accounts().ifEmpty { return }
        val structured = nano.supportsStructuredOutput()
        Log.i(TAG, "Reading notifications on device, structured output: $structured")
        var categories: List<CategoryItem>? = null
        val tried = mutableSetOf<String>()
        try {
            while (isInForeground()) {
                val unread =
                    store
                        .pendingNotificationCaptures()
                        .filter { it.state == NotificationCaptureState.UNREAD && it.id + it.text !in tried }
                if (unread.isEmpty()) break
                for ((index, capture) in unread.withIndex()) {
                    if (!isInForeground()) break
                    tried += capture.id + capture.text
                    _state.update { it.copy(readingOnDevice = unread.size - index) }
                    readCapture(nano, capture, accounts, structured)
                        ?.let { reading ->
                            val categorized =
                                withCategory(reading) { categories ?: loadCategories().also { categories = it } }
                            store.recordOnDeviceNotificationReading(capture, categorized)
                        }
                }
            }
        } finally {
            _state.update { it.copy(readingOnDevice = 0) }
            reload()
            NotificationUploadWorker.enqueue(app)
        }
    }

    // An answer that can't be used settles the capture as not a payment, so it isn't read again on every
    // start. No answer at all (a timeout or a busy model) leaves it unread for the next try.
    private suspend fun readCapture(
        nano: CategorySuggester,
        capture: NotificationCapture,
        accounts: List<AccountListItem>,
        structured: Boolean,
    ): OnDeviceNotificationReading? {
        val prompt = buildPaymentNotificationPrompt(capture, accounts, structured)
        if (!structured) {
            return nano.generateText(prompt)?.let {
                parsePaymentNotificationReply(it, accounts) ?: OnDeviceNotificationReading.NotAPayment
            }
        }
        return when (val reply = nano.generateStructured(prompt, PaymentNotificationAnswer::class)) {
            null -> null
            StructuredReply.Unreadable -> OnDeviceNotificationReading.NotAPayment
            is StructuredReply.Answer -> readingOf(reply.value, accounts) ?: OnDeviceNotificationReading.NotAPayment
        }
    }

    private suspend fun withCategory(
        reading: OnDeviceNotificationReading,
        categories: suspend () -> List<CategoryItem>,
    ): OnDeviceNotificationReading {
        if (reading !is OnDeviceNotificationReading.Payment || reading.description.isBlank()) return reading
        val offered = categories()
        if (offered.isEmpty()) return reading
        return reading.copy(categoryId = app.categorySuggester.suggest(reading.description, offered)?.id)
    }

    suspend fun accounts(): List<AccountListItem> =
        try {
            store.listSvertoAccounts()
        } catch (e: ApiException) {
            Log.w(TAG, "Accounts unavailable", e)
            emptyList()
        }

    private suspend fun loadCategories(): List<CategoryItem> =
        try {
            store.getAllCategories()
        } catch (e: ApiException) {
            Log.w(TAG, "Categories for on-device reading unavailable", e)
            emptyList()
        }

    private fun isInForeground(): Boolean =
        ProcessLifecycleOwner
            .get()
            .lifecycle.currentState
            .isAtLeast(Lifecycle.State.STARTED)

    companion object {
        fun from(context: Context): PaymentCapture = (context.applicationContext as SvertoApp).paymentCapture
    }
}

private fun sha256(text: String): String =
    MessageDigest
        .getInstance("SHA-256")
        .digest(text.toByteArray())
        .joinToString("") { "%02x".format(it) }
