@file:OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)

package com.sverto.app.feature.settings

import android.content.ClipData
import android.content.ClipDescription
import android.os.Build
import android.os.PersistableBundle
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeFlexibleTopAppBar
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SmallExtendedFloatingActionButton
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.sverto.app.core.SvertoViewModelFactory
import com.sverto.app.core.icons.LucideIcon
import com.sverto.app.feature.connectors.absoluteDate
import kotlinx.coroutines.launch
import uniffi.sverto_core.ApiToken
import java.time.OffsetDateTime

private const val MAX_TOKEN_NAME_LENGTH = 100

@Suppress("LongMethod")
@Composable
fun ApiTokensScreen(
    serverUrl: String,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    viewModel: ApiTokensViewModel = viewModel(factory = SvertoViewModelFactory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val listState = rememberLazyListState()
    val fabExpanded by remember { derivedStateOf { listState.firstVisibleItemIndex == 0 } }
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    var showCreate by remember { mutableStateOf(false) }
    var revokeTarget by remember { mutableStateOf<ApiToken?>(null) }
    val mcpUrl = serverUrl.trimEnd('/') + "/mcp"

    val haptics = LocalHapticFeedback.current
    LaunchedEffect(viewModel) {
        viewModel.events.collect { event ->
            when (event) {
                ApiTokensEvent.Saved -> haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                is ApiTokensEvent.Failed -> {
                    haptics.performHapticFeedback(HapticFeedbackType.Reject)
                    snackbarHostState.currentSnackbarData?.dismiss()
                    launch { snackbarHostState.showSnackbar(event.message) }
                }
            }
        }
    }

    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    Scaffold(
        modifier =
            modifier
                .fillMaxSize()
                .nestedScroll(scrollBehavior.nestedScrollConnection),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            LargeFlexibleTopAppBar(
                title = { Text("API tokens") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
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
        floatingActionButton = {
            SmallExtendedFloatingActionButton(
                text = { Text("New token") },
                icon = { LucideIcon(name = "plus", tint = MaterialTheme.colorScheme.onPrimaryContainer) },
                onClick = { showCreate = true },
                expanded = fabExpanded,
                modifier = Modifier.semantics { contentDescription = "New token" },
            )
        },
    ) { innerPadding ->
        LazyColumn(
            state = listState,
            modifier =
                Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
            contentPadding = PaddingValues(bottom = 96.dp),
        ) {
            item(key = "intro") {
                Text(
                    text = "For scripts and AI agents that use your Sverto data.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                )
            }
            item(key = "mcp") {
                ListItem(
                    colors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                    headlineContent = { Text("MCP server URL", style = MaterialTheme.typography.bodyLarge) },
                    supportingContent = {
                        Text(
                            text = mcpUrl,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    },
                    trailingContent = {
                        IconButton(
                            onClick = {
                                scope.launch { clipboard.setClipEntry(ClipEntry(ClipData.newPlainText("MCP server URL", mcpUrl))) }
                            },
                            modifier = Modifier.semantics { contentDescription = "Copy" },
                        ) {
                            LucideIcon(name = "copy", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    },
                )
            }
            item(key = "divider") {
                HorizontalDivider(
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                    color = MaterialTheme.colorScheme.outlineVariant,
                )
            }
            val tokens = state.tokens
            when {
                tokens == null && state.loading ->
                    item(key = "loading") {
                        Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                            LoadingIndicator()
                        }
                    }
                tokens == null -> Unit
                tokens.isEmpty() ->
                    item(key = "empty") {
                        Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                            Text(
                                text = "No API tokens.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                else ->
                    items(tokens, key = { it.id }) { token ->
                        ApiTokenRow(
                            token = token,
                            onRevoke = { revokeTarget = token },
                            modifier = Modifier.animateItem(),
                        )
                    }
            }
        }
    }

    if (showCreate) {
        CreateTokenDialog(
            onCreate = { name ->
                showCreate = false
                viewModel.create(name)
            },
            onDismiss = { showCreate = false },
        )
    }

    state.newSecret?.let { secret ->
        NewSecretDialog(
            secret = secret,
            onCopy = { scope.launch { clipboard.setClipEntry(ClipEntry(sensitiveClip(secret))) } },
            onDone = viewModel::dismissSecret,
        )
    }

    revokeTarget?.let { token ->
        AlertDialog(
            onDismissRequest = { revokeTarget = null },
            title = { Text("Revoke “${token.name}”?") },
            text = { Text("Anything using this token will stop working.") },
            confirmButton = {
                TextButton(onClick = {
                    revokeTarget = null
                    viewModel.revoke(token.id)
                }) {
                    Text("Revoke", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { revokeTarget = null }) { Text("Cancel") }
            },
        )
    }
}

@Composable
private fun ApiTokenRow(
    token: ApiToken,
    onRevoke: () -> Unit,
    modifier: Modifier = Modifier,
) {
    ListItem(
        modifier = modifier,
        colors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
        leadingContent = {
            LucideIcon(
                name = "key-round",
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(24.dp),
            )
        },
        headlineContent = {
            Text(
                text = token.name,
                style = MaterialTheme.typography.bodyLarge,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        },
        supportingContent = {
            Text(
                text = "Created ${formatCreatedDate(token.createdAt)}",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        },
        trailingContent = {
            TextButton(onClick = onRevoke) {
                Text("Revoke", color = MaterialTheme.colorScheme.error)
            }
        },
    )
}

@Composable
private fun CreateTokenDialog(
    onCreate: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    var name by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("New token") },
        text = {
            OutlinedTextField(
                value = name,
                onValueChange = { if (it.length <= MAX_TOKEN_NAME_LENGTH) name = it },
                label = { Text("Name") },
                singleLine = true,
            )
        },
        confirmButton = {
            TextButton(enabled = name.isNotBlank(), onClick = { onCreate(name.trim()) }) {
                Text("Create")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        },
    )
}

@Composable
private fun NewSecretDialog(
    secret: String,
    onCopy: () -> Unit,
    onDone: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDone,
        properties = DialogProperties(dismissOnClickOutside = false),
        title = { Text("Copy your token") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text("You won't be able to see it again.")
                SelectionContainer {
                    Text(
                        text = secret,
                        style = MaterialTheme.typography.bodyMedium,
                        fontFamily = FontFamily.Monospace,
                    )
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onCopy) { Text("Copy") }
        },
        dismissButton = {
            TextButton(onClick = onDone) { Text("Done") }
        },
    )
}

private fun sensitiveClip(secret: String): ClipData =
    ClipData.newPlainText("API token", secret).apply {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            description.extras = PersistableBundle().apply { putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true) }
        }
    }

private fun formatCreatedDate(createdAt: String): String =
    runCatching { absoluteDate(OffsetDateTime.parse(createdAt).toEpochSecond()) }.getOrElse { createdAt }
