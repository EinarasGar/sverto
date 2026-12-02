package com.sverto.app.feature.portfolio

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.InputChip
import androidx.compose.material3.InputChipDefaults
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TriStateCheckbox
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.dp
import com.sverto.app.core.Money
import uniffi.sverto_core.PortfolioFilterGroup
import uniffi.sverto_core.PortfolioFilterGroupKind
import kotlin.math.roundToInt

@Composable
fun PortfolioFilterButton(
    hiddenCount: Int,
    onClick: () -> Unit,
) {
    val description = if (hiddenCount > 0) "Filter portfolio, $hiddenCount hidden" else "Filter portfolio"
    BadgedBox(badge = { if (hiddenCount > 0) Badge(Modifier.clearAndSetSemantics {}) { Text("$hiddenCount") } }) {
        if (hiddenCount > 0) {
            FilledIconButton(onClick = onClick) { Icon(Icons.Outlined.Tune, contentDescription = description) }
        } else {
            FilledTonalIconButton(onClick = onClick) { Icon(Icons.Outlined.Tune, contentDescription = description) }
        }
    }
}

@Composable
fun PortfolioFilterChips(
    groups: List<PortfolioFilterGroup>,
    onShow: (accountIds: List<String>) -> Unit,
) {
    val haptics = LocalHapticFeedback.current
    Row(
        modifier =
            Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(top = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        groups.forEach { group ->
            val hiddenRows = group.rows.filter { it.hidden }
            val chips =
                if (hiddenRows.size == group.rows.size) {
                    listOf(Triple("${group.kind.label()} hidden", group.kind.label(), hiddenRows.map { it.accountId }))
                } else {
                    hiddenRows.map { Triple(it.name, it.name, listOf(it.accountId)) }
                }
            chips.forEach { (label, name, accountIds) ->
                InputChip(
                    selected = false,
                    onClick = {
                        haptics.performHapticFeedback(HapticFeedbackType.ToggleOn)
                        onShow(accountIds)
                    },
                    label = { Text(label, maxLines = 1) },
                    trailingIcon = {
                        Icon(
                            Icons.Filled.Close,
                            contentDescription = "Show $name",
                            modifier = Modifier.size(InputChipDefaults.AvatarSize),
                        )
                    },
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PortfolioFilterSheet(
    groups: List<PortfolioFilterGroup>,
    baseTicker: String,
    hasSavedFilter: Boolean,
    onHiddenChange: (accountIds: List<String>, hidden: Boolean) -> Unit,
    onReset: () -> Unit,
    onDismiss: () -> Unit,
) {
    val haptics = LocalHapticFeedback.current
    val setShown = { accountIds: List<String>, shown: Boolean ->
        haptics.performHapticFeedback(if (shown) HapticFeedbackType.ToggleOn else HapticFeedbackType.ToggleOff)
        onHiddenChange(accountIds, !shown)
    }
    val itemColors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceContainer)

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 12.dp, bottom = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                "Show in portfolio",
                style = MaterialTheme.typography.titleLarge,
                modifier = Modifier.weight(1f),
            )
            TextButton(
                onClick = {
                    haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                    onReset()
                },
                enabled = hasSavedFilter,
            ) {
                Text("Reset")
            }
        }
        LazyColumn(Modifier.padding(horizontal = 8.dp)) {
            groups.forEach { group ->
                item(key = "group-${group.kind}") {
                    val hiddenCount = group.rows.count { it.hidden }
                    val state =
                        when (hiddenCount) {
                            0 -> ToggleableState.On
                            group.rows.size -> ToggleableState.Off
                            else -> ToggleableState.Indeterminate
                        }
                    ListItem(
                        modifier =
                            Modifier.triStateToggleable(
                                state = state,
                                role = Role.Checkbox,
                                onClick = { setShown(group.rows.map { it.accountId }, state != ToggleableState.On) },
                            ),
                        colors = itemColors,
                        leadingContent = { TriStateCheckbox(state = state, onClick = null) },
                        headlineContent = {
                            Text(
                                group.kind.label(),
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        },
                    )
                }
                items(group.rows, key = { it.accountId }) { row ->
                    val textColor = if (row.hidden) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface
                    ListItem(
                        modifier =
                            Modifier.toggleable(
                                value = !row.hidden,
                                role = Role.Checkbox,
                                onValueChange = { shown -> setShown(listOf(row.accountId), shown) },
                            ),
                        colors = itemColors,
                        leadingContent = { Checkbox(checked = !row.hidden, onCheckedChange = null) },
                        headlineContent = { Text(row.name, color = textColor, maxLines = 1) },
                        supportingContent =
                            if (row.ownershipShare < 1.0) {
                                { Text("${(row.ownershipShare * 100).roundToInt()}% yours") }
                            } else {
                                null
                            },
                        trailingContent = {
                            val value = row.value
                            Text(
                                if (value != null) Money.format(value, baseTicker) else "—",
                                style = MaterialTheme.typography.bodyLarge,
                                color = textColor,
                                maxLines = 1,
                                modifier =
                                    if (value == null) {
                                        Modifier.semantics { contentDescription = "No exchange rate" }
                                    } else {
                                        Modifier
                                    },
                            )
                        },
                    )
                }
            }
        }
    }
}

private fun PortfolioFilterGroupKind.label() =
    when (this) {
        PortfolioFilterGroupKind.ACCOUNTS -> "Accounts"
        PortfolioFilterGroupKind.PROPERTIES -> "Properties"
        PortfolioFilterGroupKind.LIABILITIES -> "Liabilities"
    }
