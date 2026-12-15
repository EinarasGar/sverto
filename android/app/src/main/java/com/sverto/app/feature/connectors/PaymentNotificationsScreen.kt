package com.sverto.app.feature.connectors

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeFlexibleTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.sverto.app.core.SvertoViewModelFactory
import com.sverto.app.core.ai.OnDeviceAiConsent
import com.sverto.app.core.aifeatures.AiFeaturesGate
import com.sverto.app.core.icons.LucideIcon
import com.sverto.app.core.notifications.PaymentCapture
import com.sverto.app.feature.settings.OnDeviceAiConsentDialog
import com.sverto.app.feature.settings.OnDeviceModelStatus
import uniffi.sverto_core.NotificationReadingMode
import uniffi.sverto_core.NotificationWriteMode

private const val PLAY_STORE = "com.android.vending"

private enum class SetupStep { MODE, ADDING, DISCLOSURE, ACCESS, APPS }

@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun PaymentNotificationsScreen(
    aiFeaturesGate: AiFeaturesGate,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    viewModel: PaymentNotificationsViewModel = viewModel(factory = SvertoViewModelFactory),
) {
    val capture by viewModel.capture.state.collectAsStateWithLifecycle()
    val state by viewModel.state.collectAsStateWithLifecycle()
    val onDevice = rememberOnDeviceChooser(viewModel)
    var step by rememberSaveable { mutableStateOf(SetupStep.MODE) }
    var disconnected by rememberSaveable { mutableStateOf(false) }
    val context = LocalContext.current

    LifecycleResumeEffect(Unit) {
        viewModel.load()
        onPauseOrDispose { }
    }
    // The access step moves on by itself once access is granted, so going back skips it.
    fun stepBack() {
        val previous = SetupStep.entries[step.ordinal - 1]
        step = if (previous == SetupStep.ACCESS && capture.hasNotificationAccess) SetupStep.DISCLOSURE else previous
    }
    BackHandler(enabled = !capture.enabled && step != SetupStep.MODE, onBack = ::stepBack)

    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    Scaffold(
        modifier = modifier.fillMaxSize().nestedScroll(scrollBehavior.nestedScrollConnection),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        topBar = {
            LargeFlexibleTopAppBar(
                title = { Text("Payment notifications") },
                navigationIcon = {
                    IconButton(
                        onClick = {
                            if (capture.enabled || step == SetupStep.MODE) {
                                onBack()
                            } else {
                                stepBack()
                            }
                        },
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors =
                    TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surfaceContainer,
                        scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                    ),
                scrollBehavior = scrollBehavior,
            )
        },
    ) { padding ->
        val contentModifier = Modifier.fillMaxSize().padding(padding)
        if (capture.enabled) {
            PaymentNotificationsStatus(
                capture = capture,
                state = state,
                viewModel = viewModel,
                aiFeaturesGate = aiFeaturesGate,
                onDevice = onDevice,
                onDisconnected = {
                    step = SetupStep.MODE
                    disconnected = true
                },
                modifier = contentModifier,
            )
        } else {
            PaymentNotificationsSetup(
                step = step,
                onStep = { step = it },
                hasAccess = capture.hasNotificationAccess,
                state = state,
                viewModel = viewModel,
                aiFeaturesGate = aiFeaturesGate,
                onDevice = onDevice,
                onNotNow = onBack,
                modifier = contentModifier,
            )
        }
    }
    onDevice.Dialog()
    if (disconnected) {
        AlertDialog(
            onDismissRequest = onBack,
            title = { Text("Disconnected") },
            text = { Text("You can also take away Sverto's notification access in Android settings.") },
            confirmButton = {
                TextButton(onClick = {
                    openNotificationAccess(context, viewModel.capture)
                    onBack()
                }) { Text("Open settings") }
            },
            dismissButton = { TextButton(onClick = onBack) { Text("Done") } },
        )
    }
}

class OnDeviceChooser(
    private val viewModel: PaymentNotificationsViewModel,
) {
    var asking by mutableStateOf(false)
    var error by mutableStateOf<String?>(null)
    private var onChosen: (() -> Unit)? = null

    fun choose(then: () -> Unit) {
        error = null
        onChosen = then
        if (viewModel.onDeviceAi.settings.value.consent == OnDeviceAiConsent.ENABLED) check() else asking = true
    }

    fun check() {
        val then = onChosen ?: return
        onChosen = null
        viewModel.checkOnDevice { available ->
            if (available) then() else error = "This phone can't run Google's on-device AI."
        }
    }

    fun cancel() {
        asking = false
        onChosen = null
    }

    @Composable
    fun Dialog() {
        val settings by viewModel.onDeviceAi.settings.collectAsStateWithLifecycle()
        LaunchedEffect(asking, settings.consent) {
            if (asking && settings.consent == OnDeviceAiConsent.ENABLED) {
                asking = false
                check()
            }
        }
        if (asking) {
            OnDeviceAiConsentDialog(
                settings = settings,
                onTurnOn = { viewModel.onDeviceAi.setEnabled(true) },
                onNotNow = ::cancel,
            )
        }
    }
}

@Composable
private fun rememberOnDeviceChooser(viewModel: PaymentNotificationsViewModel) = remember(viewModel) { OnDeviceChooser(viewModel) }

@Suppress("LongMethod", "CyclomaticComplexMethod")
@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun PaymentNotificationsSetup(
    step: SetupStep,
    onStep: (SetupStep) -> Unit,
    hasAccess: Boolean,
    state: PaymentNotificationsUiState,
    viewModel: PaymentNotificationsViewModel,
    aiFeaturesGate: AiFeaturesGate,
    onDevice: OnDeviceChooser,
    onNotNow: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val capture = viewModel.capture
    val watched =
        capture.state
            .collectAsStateWithLifecycle()
            .value.watchedApps
    val onDeviceConsent =
        viewModel.onDeviceAi.settings
            .collectAsStateWithLifecycle()
            .value.consent
    val chosenApps = remember { mutableStateMapOf<String, String>() }
    LaunchedEffect(watched) { watched.forEach { chosenApps.putIfAbsent(it.appId, it.appName) } }
    var chosenMode by rememberSaveable { mutableStateOf<NotificationReadingMode?>(null) }
    val mode = chosenMode?.takeUnless { it == NotificationReadingMode.SERVER && !state.aiFeaturesEnabled }
    var chosenWriteMode by rememberSaveable { mutableStateOf<NotificationWriteMode?>(null) }
    val writeMode = chosenWriteMode ?: state.writeMode
    var openedAccessSettings by rememberSaveable { mutableStateOf(false) }
    var returnedWithoutAccess by rememberSaveable { mutableStateOf(false) }

    LifecycleResumeEffect(step) {
        if (step == SetupStep.ACCESS) {
            if (capture.hasNotificationAccess()) onStep(SetupStep.APPS) else returnedWithoutAccess = openedAccessSettings
        }
        onPauseOrDispose { }
    }

    fun finish() {
        onDevice.error = null
        viewModel.finishSetup(mode ?: return, writeMode ?: return)
    }

    LaunchedEffect(mode, writeMode, step) {
        when {
            mode == null && step != SetupStep.MODE -> onStep(SetupStep.MODE)
            writeMode == null && step > SetupStep.ADDING -> onStep(SetupStep.ADDING)
        }
    }

    when (step) {
        SetupStep.MODE ->
            SetupPage(
                icon = "scan-text",
                title = "Where should payments be read?",
                primary = "Continue",
                primaryEnabled = mode != null,
                onPrimary = { onStep(SetupStep.ADDING) },
                secondary = "Not now",
                onSecondary = onNotNow,
                modifier = modifier,
            ) {
                ReadingModeChoice(
                    mode = mode,
                    aiFeaturesEnabled = state.aiFeaturesEnabled,
                    onDeviceEnabled = onDeviceConsent == OnDeviceAiConsent.ENABLED,
                    onDeviceSupported = state.onDeviceSupported,
                    onServer = {
                        aiFeaturesGate.runWhenEnabled {
                            viewModel.load()
                            chosenMode = NotificationReadingMode.SERVER
                        }
                    },
                    onDevice = { onDevice.choose { chosenMode = NotificationReadingMode.ON_DEVICE } },
                )
                if (mode == NotificationReadingMode.ON_DEVICE) {
                    OnDeviceModelStatus(
                        viewModel.onDeviceAi,
                        containerColor = MaterialTheme.colorScheme.surfaceBright,
                        modifier = Modifier.clip(RoundedCornerShape(20.dp)),
                    )
                }
                onDevice.error?.let { Note(it) }
            }
        SetupStep.ADDING ->
            SetupPage(
                icon = "list-checks",
                title = "How should payments be added?",
                primary = "Continue",
                primaryEnabled = writeMode != null,
                onPrimary = { onStep(SetupStep.DISCLOSURE) },
                modifier = modifier,
            ) {
                WriteModeChoice(mode = writeMode, onChoose = { chosenWriteMode = it })
                Body("You can change this later on the Payment notifications page.")
            }
        SetupStep.DISCLOSURE ->
            SetupPage(
                icon = "bell-ring",
                title = "Add payments from your notifications",
                primary = "Agree and continue",
                onPrimary = { onStep(if (hasAccess) SetupStep.APPS else SetupStep.ACCESS) },
                modifier = modifier,
            ) {
                if (mode != null && writeMode != null) Disclosure(mode, writeMode)
            }
        SetupStep.ACCESS ->
            SetupPage(
                icon = "shield-check",
                title = "Allow notification access",
                primary = "Open settings",
                onPrimary = {
                    openedAccessSettings = true
                    openNotificationAccess(context, capture)
                },
                modifier = modifier,
            ) {
                Body(
                    "Android asks you to let Sverto read notifications. Turn on Sverto in the next screen, " +
                        "then come back. Sverto only looks at the apps you choose next.",
                )
                if (returnedWithoutAccess && !hasAccess && restrictedSettingsApply(context)) {
                    Note(
                        "Android blocks this setting for apps installed outside Google Play. Open App info, tap ⋮, " +
                            "choose \"Allow restricted settings\", then try again.",
                    )
                    TextButton(onClick = { openAppDetails(context) }) { Text("Open App info") }
                }
            }
        SetupStep.APPS ->
            SetupPage(
                icon = null,
                title = "Choose your banking apps",
                primary = "Finish",
                primaryEnabled = chosenApps.isNotEmpty() && !state.savingSetup,
                onPrimary = {
                    watched.filter { it.appId !in chosenApps }.forEach { capture.unwatchApp(it.appId) }
                    chosenApps.filterKeys { id -> watched.none { it.appId == id } }.forEach { (id, name) -> capture.watchApp(id, name) }
                    finish()
                },
                scrolls = false,
                modifier = modifier,
            ) {
                Body(
                    "Sverto reads payments from these apps' notifications, starting now. Earlier notifications aren't read.",
                    Modifier.padding(horizontal = 16.dp),
                )
                state.error?.let {
                    Text(
                        text = it,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.error,
                        modifier = Modifier.padding(horizontal = 16.dp),
                    )
                }
                AppChooser(
                    selected = chosenApps,
                    onToggle = { app -> if (chosenApps.remove(app.appId) == null) chosenApps[app.appId] = app.name },
                    modifier = Modifier.weight(1f),
                    contentPadding = PaddingValues(bottom = 8.dp),
                )
            }
    }
}

@Composable
private fun SetupPage(
    icon: String?,
    title: String,
    primary: String,
    onPrimary: () -> Unit,
    modifier: Modifier = Modifier,
    primaryEnabled: Boolean = true,
    secondary: String? = null,
    onSecondary: () -> Unit = {},
    scrolls: Boolean = true,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(modifier) {
        Column(
            modifier =
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .then(if (scrolls) Modifier.verticalScroll(rememberScrollState()) else Modifier)
                    .padding(horizontal = if (scrolls) 16.dp else 0.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            if (icon != null) {
                ProviderAvatar(icon = icon, size = 64.dp, modifier = Modifier.align(Alignment.CenterHorizontally))
            }
            Text(
                text = title,
                style = MaterialTheme.typography.headlineSmall,
                modifier = Modifier.padding(horizontal = if (scrolls) 0.dp else 16.dp),
            )
            content()
        }
        Column(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 12.dp).navigationBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            HeroButton(text = primary, onClick = onPrimary, enabled = primaryEnabled, modifier = Modifier.fillMaxWidth())
            if (secondary != null) TextButton(onClick = onSecondary) { Text(secondary) }
        }
    }
}

@Composable
private fun Body(
    text: String,
    modifier: Modifier = Modifier,
) {
    Text(
        text = text,
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
internal fun Note(text: String) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.tertiaryContainer,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onTertiaryContainer,
            modifier = Modifier.padding(16.dp),
        )
    }
}

@Composable
private fun Disclosure(
    mode: NotificationReadingMode,
    writeMode: NotificationWriteMode,
) {
    Surface(shape = RoundedCornerShape(20.dp), color = MaterialTheme.colorScheme.surfaceBright) {
        Column(Modifier.padding(vertical = 8.dp)) {
            DisclosureRow(
                icon = "eye",
                title = "What Sverto reads",
                body =
                    "Notifications from the banking and payment apps you choose, and only those with a number in them. " +
                        "Other apps' notifications are never read.",
            )
            DisclosureRow(
                icon = "send",
                title = "What leaves this phone",
                body =
                    if (mode == NotificationReadingMode.ON_DEVICE) {
                        "Google's on-device AI reads each notification on this phone while Sverto is open. Only the " +
                            "amount, currency, merchant and account are sent to Sverto, with the app's name and the " +
                            "notification's time."
                    } else {
                        "Each notification's title and text are sent to Sverto and its AI provider to be read, and " +
                            "aren't stored. The app's name and the notification's time go with them."
                    },
            )
            when (writeMode) {
                NotificationWriteMode.TRUSTED ->
                    DisclosureRow(
                        icon = "wallet",
                        title = "Payments change balances right away",
                        body =
                            "Each payment is added as a transaction to the account it belongs to as soon as it's " +
                                "read. Your bank's records are matched to it later.",
                    )
                NotificationWriteMode.GHOST ->
                    DisclosureRow(
                        icon = "wallet",
                        title = "Payments change balances right away",
                        body =
                            "Each payment is added to the account it belongs to as soon as it's read, marked for " +
                                "review so you can check it. Your bank's records are matched to it later.",
                    )
                NotificationWriteMode.ASK ->
                    DisclosureRow(
                        icon = "list-checks",
                        title = "You approve every payment",
                        body =
                            "Each new payment waits in To review until you add or discard it. A payment that's " +
                                "already in Sverto, for example from your bank, is matched to it without asking.",
                    )
            }
            DisclosureRow(
                icon = "circle-stop",
                title = "How to stop",
                body =
                    "Turn reading off or disconnect here at any time, or turn off notification access for Sverto in " +
                        "Android settings.",
            )
        }
    }
}

@Composable
private fun DisclosureRow(
    icon: String,
    title: String,
    body: String,
) {
    Row(Modifier.padding(horizontal = 16.dp, vertical = 10.dp)) {
        LucideIcon(name = icon, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(top = 2.dp).size(20.dp))
        Spacer(Modifier.size(16.dp))
        Column {
            Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
            Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
internal fun ReadingModeChoice(
    mode: NotificationReadingMode?,
    aiFeaturesEnabled: Boolean,
    onDeviceEnabled: Boolean,
    onDeviceSupported: Boolean,
    onServer: () -> Unit,
    onDevice: () -> Unit,
    onOff: (() -> Unit)? = null,
) {
    Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        onOff?.let {
            ModeOption(
                selected = mode == NotificationReadingMode.OFF,
                title = "Off",
                body =
                    "Sverto ignores payment notifications and drops any it hasn't read yet. Turning reading back on " +
                        "starts with new notifications.",
                onClick = it,
            )
        }
        ModeOption(
            selected = mode == NotificationReadingMode.SERVER,
            dimmed = !aiFeaturesEnabled,
            title = "On Sverto's server",
            body =
                if (aiFeaturesEnabled) {
                    "Works on every phone, also when Sverto is closed. The notification text goes to Sverto and its AI " +
                        "provider to be read, and isn't stored."
                } else {
                    "Needs AI features, which are off. Tap to turn them on."
                },
            onClick = onServer,
        )
        ModeOption(
            selected = mode == NotificationReadingMode.ON_DEVICE,
            enabled = onDeviceSupported,
            dimmed = !onDeviceEnabled || !onDeviceSupported,
            title = "On this phone",
            body =
                when {
                    !onDeviceSupported -> "This phone can't run Google's on-device AI."
                    !onDeviceEnabled -> "Needs on-device AI, which is off. Tap to turn it on."
                    else ->
                        "Google's on-device AI reads payments while Sverto is open, so the text never leaves this phone."
                },
            onClick = onDevice,
        )
    }
}

@Composable
internal fun WriteModeChoice(
    mode: NotificationWriteMode?,
    onChoose: (NotificationWriteMode) -> Unit,
) {
    Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        ModeOption(
            selected = mode == NotificationWriteMode.TRUSTED,
            title = "Add automatically",
            body = "Each payment becomes a transaction as soon as it's read.",
            onClick = { onChoose(NotificationWriteMode.TRUSTED) },
        )
        ModeOption(
            selected = mode == NotificationWriteMode.GHOST,
            title = "Add and mark for review",
            body = "Each payment is added right away and marked, so you can check it later in Transactions.",
            onClick = { onChoose(NotificationWriteMode.GHOST) },
        )
        ModeOption(
            selected = mode == NotificationWriteMode.ASK,
            title = "Ask before adding",
            body =
                "Each payment waits in To review until you add or discard it. Payments already in Sverto are " +
                    "matched without asking.",
            onClick = { onChoose(NotificationWriteMode.ASK) },
        )
    }
}

@Composable
private fun ModeOption(
    selected: Boolean,
    title: String,
    body: String,
    onClick: () -> Unit,
    enabled: Boolean = true,
    dimmed: Boolean = false,
) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = if (selected) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surfaceBright,
        modifier =
            Modifier
                .fillMaxWidth()
                .selectable(selected = selected, enabled = enabled, role = Role.RadioButton, onClick = onClick),
    ) {
        Row(Modifier.padding(vertical = 12.dp), verticalAlignment = Alignment.Top) {
            RadioButton(selected = selected, onClick = null, enabled = !dimmed, modifier = Modifier.padding(horizontal = 12.dp))
            Column(Modifier.padding(end = 16.dp)) {
                Text(
                    title,
                    style = MaterialTheme.typography.titleMedium,
                    color = if (dimmed) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface,
                )
                Spacer(Modifier.height(2.dp))
                Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

internal fun openNotificationAccess(
    context: Context,
    capture: PaymentCapture,
) {
    val detail =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, capture.listenerComponent.flattenToString())
        } else {
            null
        }
    try {
        context.startActivity(detail ?: Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
    } catch (_: ActivityNotFoundException) {
        context.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
    }
}

private fun openAppDetails(context: Context) {
    context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))
}

private fun restrictedSettingsApply(context: Context): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
        context.packageManager.getInstallSourceInfo(context.packageName).installingPackageName != PLAY_STORE
