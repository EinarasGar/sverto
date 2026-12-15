package com.sverto.app.feature.connectors

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sverto.app.core.Money
import com.sverto.app.core.ai.OnDeviceAiConsent
import com.sverto.app.core.ai.OnDeviceModelState
import com.sverto.app.core.aifeatures.AiFeaturesGate
import com.sverto.app.core.icons.LucideIcon
import com.sverto.app.core.notifications.PaymentCaptureState
import com.sverto.app.feature.settings.OnDeviceModelStatus
import uniffi.sverto_core.NotificationCapture
import uniffi.sverto_core.NotificationCaptureOutcome
import uniffi.sverto_core.NotificationCaptureState
import uniffi.sverto_core.NotificationReadingMode

private class Health(
    val icon: String,
    val title: String,
    val body: String,
    val container: Color,
    val content: Color,
    val action: String? = null,
)

@Composable
private fun health(
    capture: PaymentCaptureState,
    readsOnDevice: Boolean,
    modelReady: Boolean,
): Health {
    val apps = capture.watchedApps.size
    return when {
        capture.readingMode == NotificationReadingMode.OFF ->
            Health(
                "pause",
                "Off",
                "Sverto isn't reading payment notifications.",
                MaterialTheme.colorScheme.surfaceContainerHighest,
                MaterialTheme.colorScheme.onSurface,
            )
        !capture.hasNotificationAccess ->
            Health(
                "bell-off",
                "Access is off",
                "Android isn't letting Sverto read notifications, so payments aren't captured.",
                MaterialTheme.colorScheme.errorContainer,
                MaterialTheme.colorScheme.onErrorContainer,
                action = "Fix",
            )
        capture.pending > 0 ->
            Health(
                "clock",
                "${capture.pending} waiting",
                if (readsOnDevice && capture.unread > 0 && !modelReady) {
                    "They're read once Gemini Nano is downloaded."
                } else if (readsOnDevice && capture.unread > 0) {
                    "They're read the next time Sverto is open."
                } else {
                    "They're added once Sverto reaches the server."
                },
                MaterialTheme.colorScheme.secondaryContainer,
                MaterialTheme.colorScheme.onSecondaryContainer,
            )
        else ->
            Health(
                "bell-ring",
                "Capturing",
                if (apps == 1) "Watching 1 app" else "Watching $apps apps",
                MaterialTheme.colorScheme.primaryContainer,
                MaterialTheme.colorScheme.onPrimaryContainer,
            )
    }
}

@Suppress("LongMethod", "CyclomaticComplexMethod")
@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
internal fun PaymentNotificationsStatus(
    capture: PaymentCaptureState,
    state: PaymentNotificationsUiState,
    viewModel: PaymentNotificationsViewModel,
    aiFeaturesGate: AiFeaturesGate,
    onDevice: OnDeviceChooser,
    onDisconnected: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val paymentCapture = viewModel.capture
    val onDeviceSettings by viewModel.onDeviceAi.settings.collectAsStateWithLifecycle()
    val readsOnDevice = capture.readingMode == NotificationReadingMode.ON_DEVICE
    val accountNames = remember(state.accounts) { state.accounts.associate { it.id to it.name } }
    var choosingApps by remember { mutableStateOf(false) }
    var confirmDisconnect by remember { mutableStateOf(false) }
    val model by viewModel.onDeviceAi.modelState.collectAsStateWithLifecycle()
    val status = health(capture, readsOnDevice, modelReady = model == OnDeviceModelState.Ready)

    Column(
        modifier =
            modifier
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp),
    ) {
        Spacer(Modifier.height(8.dp))
        Surface(shape = RoundedCornerShape(24.dp), color = status.container, modifier = Modifier.fillMaxWidth()) {
            Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                LucideIcon(name = status.icon, tint = status.content, modifier = Modifier.size(28.dp))
                Spacer(Modifier.size(16.dp))
                Column(Modifier.weight(1f)) {
                    Text(status.title, style = MaterialTheme.typography.titleLarge, color = status.content)
                    Text(status.body, style = MaterialTheme.typography.bodyMedium, color = status.content)
                    capture.recent.maxOfOrNull { it.postedAt }?.let {
                        Text(
                            "Last capture ${relativeTime(it)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = status.content,
                        )
                    }
                }
                status.action?.let { action ->
                    Spacer(Modifier.size(8.dp))
                    Button(
                        onClick = { openNotificationAccess(context, paymentCapture) },
                        shapes = ButtonDefaults.shapes(),
                    ) { Text(action) }
                }
            }
        }

        SectionHeader("Watched apps", action = "Add") { choosingApps = true }
        Group(capture.watchedApps, key = { it.appId }) { app ->
            ListItem(
                colors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceBright),
                leadingContent = { AppIcon(app.appId) },
                headlineContent = { Text(app.appName) },
                trailingContent = {
                    IconButton(onClick = { paymentCapture.unwatchApp(app.appId) }) {
                        Icon(Icons.Outlined.Close, contentDescription = "Stop watching ${app.appName}")
                    }
                },
            )
        }

        SectionHeader("Reading payments")
        ReadingModeChoice(
            mode = capture.readingMode,
            aiFeaturesEnabled = state.aiFeaturesEnabled,
            onDeviceEnabled = onDeviceSettings.consent == OnDeviceAiConsent.ENABLED,
            onDeviceSupported = state.onDeviceSupported,
            onOff = { paymentCapture.setReadingMode(NotificationReadingMode.OFF) },
            onServer = {
                aiFeaturesGate.runWhenEnabled {
                    viewModel.load()
                    paymentCapture.setReadingMode(NotificationReadingMode.SERVER)
                }
            },
            onDevice = { onDevice.choose { paymentCapture.setReadingMode(NotificationReadingMode.ON_DEVICE) } },
        )
        if (capture.readingMode == NotificationReadingMode.ON_DEVICE) {
            OnDeviceModelStatus(
                viewModel.onDeviceAi,
                containerColor = MaterialTheme.colorScheme.surfaceBright,
                modifier = Modifier.padding(top = 8.dp).clip(RoundedCornerShape(20.dp)),
            )
        }
        onDevice.error?.let {
            Spacer(Modifier.height(8.dp))
            Note(it)
        }

        SectionHeader("Adding payments")
        WriteModeChoice(mode = state.writeMode, onChoose = viewModel::setWriteMode)
        Spacer(Modifier.height(8.dp))
        Hint("Changes apply to new payments. Payments waiting in To review stay there.")

        SectionHeader("Recent captures")
        if (capture.recent.isEmpty()) Hint("Payments from your watched apps show up here as they arrive.")
        Group(capture.recent, key = { it.id }) { item -> CaptureRow(item, accountNames) }

        Spacer(Modifier.height(24.dp))
        state.error?.let {
            Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium)
            Spacer(Modifier.height(8.dp))
        }
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            OutlinedButton(
                onClick = { confirmDisconnect = true },
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.error),
            ) { Text("Disconnect") }
        }
        Spacer(Modifier.height(16.dp))
        Spacer(Modifier.navigationBarsPadding())
    }

    if (choosingApps) {
        WatchedAppsSheet(
            watched = capture.watchedApps.associate { it.appId to it.appName },
            onDone = { chosen ->
                capture.watchedApps.filter { it.appId !in chosen }.forEach { paymentCapture.unwatchApp(it.appId) }
                chosen.filterKeys { id -> capture.watchedApps.none { it.appId == id } }.forEach { (id, name) ->
                    paymentCapture.watchApp(id, name)
                }
                choosingApps = false
            },
            onDismiss = { choosingApps = false },
        )
    }

    if (confirmDisconnect) {
        AlertDialog(
            onDismissRequest = { confirmDisconnect = false },
            title = { Text("Disconnect payment notifications?") },
            text = {
                Text(
                    "Sverto stops reading notifications and forgets the captures and apps on this phone. " +
                        "Transactions already added stay.",
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    confirmDisconnect = false
                    viewModel.disconnect(onDisconnected)
                }) { Text("Disconnect", color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = { TextButton(onClick = { confirmDisconnect = false }) { Text("Cancel") } },
        )
    }
}

@Composable
private fun SectionHeader(
    title: String,
    action: String? = null,
    onAction: () -> Unit = {},
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.fillMaxWidth().padding(top = 24.dp, bottom = 8.dp).height(40.dp),
    ) {
        Text(
            title,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.weight(1f),
        )
        if (action != null) TextButton(onClick = onAction) { Text(action) }
    }
}

@Composable
private fun Hint(text: String) {
    Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable
private fun <T> Group(
    items: List<T>,
    key: (T) -> Any,
    row: @Composable (T) -> Unit,
) {
    if (items.isEmpty()) return
    Surface(shape = RoundedCornerShape(20.dp), color = MaterialTheme.colorScheme.surfaceBright) {
        Column {
            items.forEachIndexed { index, item ->
                androidx.compose.runtime.key(key(item)) { row(item) }
                if (index < items.lastIndex) HorizontalDivider()
            }
        }
    }
}

@Composable
private fun CaptureRow(
    item: NotificationCapture,
    accountNames: Map<String, String>,
) {
    val account = item.accountId?.let { accountNames[it] }
    val (icon, outcome) =
        when (item.outcome) {
            NotificationCaptureOutcome.CREATED -> "circle-check" to "Added${account?.let { " to $it" }.orEmpty()}"
            NotificationCaptureOutcome.ATTACHED -> "link" to "Matched a transaction${account?.let { " in $it" }.orEmpty()}"
            NotificationCaptureOutcome.HELD -> "copy" to "Possible duplicate, check To review"
            NotificationCaptureOutcome.AWAITING_APPROVAL -> "list-checks" to "Sent to To review"
            NotificationCaptureOutcome.ALREADY_SEEN -> "history" to "Already recorded"
            NotificationCaptureOutcome.IGNORED -> "circle-minus" to "Not a payment"
            NotificationCaptureOutcome.UNROUTED -> "circle-question-mark" to "Which account?"
            NotificationCaptureOutcome.REJECTED -> "circle-alert" to "Couldn't be sent"
            null ->
                if (item.state == NotificationCaptureState.UNREAD) {
                    "clock" to "Waiting to be read"
                } else {
                    "cloud-upload" to "Waiting to upload"
                }
        }
    ListItem(
        colors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceBright),
        leadingContent = {
            LucideIcon(name = icon, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(24.dp))
        },
        headlineContent = {
            Text(item.description ?: item.title ?: item.appName, maxLines = 1, overflow = TextOverflow.Ellipsis)
        },
        supportingContent = {
            Column {
                Text(
                    "${item.appName} · ${relativeTime(item.postedAt)}",
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(outcome, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        },
        trailingContent = {
            val amount = item.amount
            val currency = item.currency
            if (amount != null && currency != null) {
                Text(Money.format(amount, currency, signed = true), style = MaterialTheme.typography.bodyLarge)
            }
        },
    )
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun WatchedAppsSheet(
    watched: Map<String, String>,
    onDone: (Map<String, String>) -> Unit,
    onDismiss: () -> Unit,
) {
    val chosen = remember { mutableStateMapOf<String, String>().apply { putAll(watched) } }
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
    ) {
        Column(Modifier.fillMaxHeight(0.9f)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp),
            ) {
                Text("Watched apps", style = MaterialTheme.typography.titleLarge)
                Button(onClick = { onDone(chosen.toMap()) }, shapes = ButtonDefaults.shapes()) { Text("Done") }
            }
            AppChooser(
                selected = chosen,
                onToggle = { app -> if (chosen.remove(app.appId) == null) chosen[app.appId] = app.name },
                modifier = Modifier.weight(1f),
            )
        }
    }
}
