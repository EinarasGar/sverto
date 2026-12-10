package com.sverto.app.feature.transactions.create

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ShowChart
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Category
import androidx.compose.material.icons.outlined.History
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@Suppress("NewApi")
private val dateFormatter = DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.US)

@Suppress("NewApi")
private val shortDateFormatter = DateTimeFormatter.ofPattern("MMM d", Locale.US)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DateChip(
    dateEpochSeconds: Long?,
    onSelectDate: (Long) -> Unit,
    modifier: Modifier = Modifier,
) {
    var showDialog by remember { mutableStateOf(false) }
    val displayText =
        dateEpochSeconds?.let { formatRelativeDate(it) } ?: "Select date"

    Surface(
        shape = RoundedCornerShape(percent = 50),
        color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f),
        modifier = modifier.clickable { showDialog = true },
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(
                imageVector = Icons.Outlined.CalendarMonth,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onPrimaryContainer,
                modifier = Modifier.size(18.dp),
            )
            Spacer(Modifier.width(8.dp))
            Text(
                text = displayText,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onPrimaryContainer,
            )
        }
    }

    if (showDialog) {
        val state =
            rememberDatePickerState(
                initialSelectedDateMillis =
                    (dateEpochSeconds ?: (System.currentTimeMillis() / 1000)) * 1000,
            )
        DatePickerDialog(
            onDismissRequest = { showDialog = false },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { onSelectDate(it) }
                    showDialog = false
                }) { Text("OK") }
            },
            dismissButton = {
                TextButton(onClick = { showDialog = false }) { Text("Cancel") }
            },
        ) {
            DatePicker(state = state)
        }
    }
}

@Suppress("NewApi")
private fun formatRelativeDate(epochSeconds: Long): String {
    val date =
        Instant
            .ofEpochSecond(epochSeconds)
            .atZone(ZoneId.systemDefault())
            .toLocalDate()
    val today =
        @Suppress("NewApi")
        java.time.LocalDate.now(ZoneId.systemDefault())
    return when (date) {
        today -> "Today, ${date.format(shortDateFormatter)}"
        today.minusDays(1) -> "Yesterday, ${date.format(shortDateFormatter)}"
        else -> date.format(dateFormatter)
    }
}

@Composable
fun AccountPickerField(
    selectedName: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Account",
    tint: Color = MaterialTheme.colorScheme.primary,
) {
    PickerField(
        label = label,
        value = selectedName.ifEmpty { null },
        leadingIcon = Icons.Outlined.AccountBalanceWallet,
        iconTint = tint,
        placeholder = "Choose account",
        onClick = onClick,
        modifier = modifier,
    )
}

@Composable
fun AssetPickerField(
    selectedDisplay: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Asset",
    tint: Color = MaterialTheme.colorScheme.tertiary,
) {
    PickerField(
        label = label,
        value = selectedDisplay.ifEmpty { null },
        leadingIcon = Icons.AutoMirrored.Outlined.ShowChart,
        iconTint = tint,
        placeholder = "Search assets",
        onClick = onClick,
        modifier = modifier,
    )
}

@Composable
fun CategoryPickerField(
    selectedName: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    aiLoading: Boolean = false,
    aiFilled: Boolean = false,
) {
    PickerField(
        label = "Category",
        value = selectedName.ifEmpty { null },
        leadingIcon = Icons.Outlined.Category,
        iconTint = MaterialTheme.colorScheme.secondary,
        placeholder = "Choose a category",
        trailingBadge = if (aiFilled) Icons.Default.AutoAwesome else null,
        aiLoading = aiLoading,
        onClick = onClick,
        modifier = modifier,
    )
}

@Composable
fun DatePickerField(
    dateEpochSeconds: Long?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    PickerField(
        label = "Date",
        value = dateEpochSeconds?.let { formatRelativeDate(it) },
        leadingIcon = Icons.Outlined.CalendarMonth,
        placeholder = "Select date",
        onClick = onClick,
        modifier = modifier,
    )
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun DescriptionField(
    value: String,
    onValueChange: (String) -> Unit,
    onCommit: () -> Unit,
    modifier: Modifier = Modifier,
    placeholder: String? = null,
) {
    var focused by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    val imeVisible = WindowInsets.isImeVisible
    val currentOnCommit by rememberUpdatedState(onCommit)
    LaunchedEffect(focused, imeVisible) {
        if (focused && imeVisible) {
            editing = true
        } else if (editing) {
            editing = false
            currentOnCommit()
        }
    }
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text("Description") },
        placeholder = placeholder?.let { { Text(it) } },
        modifier =
            modifier
                .fillMaxWidth()
                .onFocusChanged { focused = it.isFocused },
        singleLine = false,
        minLines = 2,
        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
        shape = MaterialTheme.shapes.large,
        colors =
            OutlinedTextFieldDefaults.colors(
                focusedContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainer,
            ),
    )
}

@Composable
fun CounterpartyField(
    label: String,
    value: String,
    suggestions: List<String>,
    onValueChange: (String) -> Unit,
    onSearch: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val focusManager = LocalFocusManager.current
    val bringIntoViewRequester = remember { BringIntoViewRequester() }
    val shown =
        suggestions
            .filterNot { it.equals(value.trim(), ignoreCase = true) }
            .take(MAX_SHOWN_COUNTERPARTIES)
    val expanded = focused && shown.isNotEmpty()
    val scope = rememberCoroutineScope()

    Column(
        modifier =
            modifier
                .bringIntoViewRequester(bringIntoViewRequester)
                .onSizeChanged { if (expanded) scope.launch { bringIntoViewRequester.bringIntoView() } },
    ) {
        OutlinedTextField(
            value = value,
            onValueChange = {
                onValueChange(it)
                onSearch(it)
            },
            label = { Text(label) },
            placeholder = { Text("Name") },
            leadingIcon = { Icon(Icons.Outlined.Person, contentDescription = null) },
            singleLine = true,
            keyboardOptions =
                KeyboardOptions(
                    capitalization = KeyboardCapitalization.Words,
                    imeAction = ImeAction.Done,
                ),
            keyboardActions = KeyboardActions(onDone = { focusManager.clearFocus() }),
            shape = MaterialTheme.shapes.large,
            colors =
                OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                    unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                ),
            modifier =
                Modifier
                    .fillMaxWidth()
                    .onFocusChanged { state ->
                        if (state.isFocused && !focused) onSearch(value)
                        focused = state.isFocused
                    },
        )
        AnimatedVisibility(visible = expanded) {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainerHigh,
                shape = MaterialTheme.shapes.large,
                modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
            ) {
                Column(modifier = Modifier.padding(vertical = 8.dp)) {
                    shown.forEach { name ->
                        DropdownMenuItem(
                            text = { Text(name, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                            leadingIcon = { Icon(Icons.Outlined.History, contentDescription = null) },
                            onClick = {
                                onValueChange(name)
                                focusManager.clearFocus()
                            },
                        )
                    }
                }
            }
        }
    }
}

private const val MAX_SHOWN_COUNTERPARTIES = 5
