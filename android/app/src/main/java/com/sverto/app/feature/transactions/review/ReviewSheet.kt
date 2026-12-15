package com.sverto.app.feature.transactions.review

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.sverto.app.core.Money
import com.sverto.app.core.icons.LucideIcon
import com.sverto.app.core.notifications.PaymentCapture
import com.sverto.app.feature.connectors.CONNECTORS
import com.sverto.app.feature.imports.review.importDate
import com.sverto.app.feature.transactions.held.HeldTransactionsUiState
import kotlinx.coroutines.launch
import uniffi.sverto_core.AccountListItem
import uniffi.sverto_core.HeldTransaction
import uniffi.sverto_core.HeldTransactionDecision
import uniffi.sverto_core.NotificationCapture
import uniffi.sverto_core.TransactionCandidate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReviewSheet(
    item: ReviewItem,
    heldState: HeldTransactionsUiState,
    onDecide: (String, HeldTransactionDecision) -> Unit,
    onRetryUpload: (String) -> Unit,
    onDismissUpload: (String) -> Unit,
    onClose: () -> Unit,
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val closeThen: (() -> Unit) -> Unit = { action ->
        scope.launch { sheetState.hide() }.invokeOnCompletion {
            action()
            onClose()
        }
    }

    val decided = item is ReviewItem.Held && heldState.items.none { it.id == item.held.id }
    LaunchedEffect(decided) { if (decided) closeThen {} }

    ModalBottomSheet(onDismissRequest = onClose, sheetState = sheetState) {
        Column(Modifier.padding(start = 24.dp, end = 24.dp, bottom = 24.dp)) {
            when (item) {
                is ReviewItem.Held ->
                    HeldDecision(
                        held = item.held,
                        deciding = heldState.decidingId == item.held.id,
                        enabled = heldState.decidingId == null,
                        error = heldState.error?.takeIf { it.heldTransactionId == item.held.id }?.message,
                        onDecide = { decision -> onDecide(item.held.id, decision) },
                    )
                is ReviewItem.Unrouted ->
                    UnroutedPayment(
                        capture = item.capture,
                        onAssign = { accountId ->
                            closeThen { PaymentCapture.from(context).assignAccount(item.capture.id, accountId) }
                        },
                    )
                is ReviewItem.Upload ->
                    FailedUpload(
                        message = item.item.errorMessage,
                        onRetry = { closeThen { onRetryUpload(item.item.id) } },
                        onDismiss = { closeThen { onDismissUpload(item.item.id) } },
                    )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun ColumnScope.HeldDecision(
    held: HeldTransaction,
    deciding: Boolean,
    enabled: Boolean,
    error: String?,
    onDecide: (HeldTransactionDecision) -> Unit,
) {
    var selectedId by rememberSaveable(held.id) { mutableStateOf(held.candidates.firstOrNull()?.id) }
    val candidate = held.candidates.firstOrNull { it.id == selectedId } ?: held.candidates.firstOrNull()
    val connector = CONNECTORS.firstOrNull { it.kind == held.providerKind }

    Text(
        text = if (candidate == null) "Add this payment?" else "Already in Sverto?",
        style = MaterialTheme.typography.headlineSmall,
    )
    Spacer(Modifier.height(16.dp))
    ComparedTransaction(
        label = listOf(connector?.name ?: held.providerKind, held.accountName).filter { it.isNotBlank() }.joinToString(" · "),
        icon = connector?.icon ?: "landmark",
        description = held.description,
        detail = importDate(held.date),
        amount = held.amountDisplay,
    )
    Spacer(Modifier.height(16.dp))

    when {
        held.awaitingApproval ->
            Text(
                text =
                    "Payments from notifications wait for you before they're added. You can change this on the " +
                        "Payment notifications page.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        held.candidates.isEmpty() ->
            Text(
                text =
                    "It looked like a transaction you had, but that one was deleted or already matched " +
                        "another payment from this bank account.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        held.candidates.size == 1 -> {
            val only = held.candidates.first()
            ComparedTransaction(
                label = "Already in Sverto",
                icon = only.categoryIcon ?: "receipt",
                description = only.description ?: "No description",
                detail = only.detail(),
                amount = only.amountDisplay,
            )
        }
        else -> {
            Text(
                text = "Possible matches in Sverto",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(6.dp))
            Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                held.candidates.forEach { option ->
                    CandidateOption(
                        candidate = option,
                        selected = option.id == candidate?.id,
                        enabled = enabled,
                        onSelect = { selectedId = option.id },
                    )
                }
            }
        }
    }

    if (error != null) {
        Spacer(Modifier.height(12.dp))
        Text(text = error, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error)
    }
    if (deciding) {
        Spacer(Modifier.height(12.dp))
        LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
    }
    Spacer(Modifier.height(20.dp))

    if (held.awaitingApproval) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = { onDecide(HeldTransactionDecision.Discard) },
                enabled = enabled,
                shapes = ButtonDefaults.shapes(),
                modifier = Modifier.weight(1f),
            ) { Text("Discard") }
            Button(
                onClick = { onDecide(HeldTransactionDecision.Different) },
                enabled = enabled,
                shapes = ButtonDefaults.shapes(),
                modifier = Modifier.weight(1f),
            ) { Text("Add") }
        }
    } else if (candidate == null) {
        Button(
            onClick = { onDecide(HeldTransactionDecision.Different) },
            enabled = enabled,
            shapes = ButtonDefaults.shapes(),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Add it") }
    } else {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                onClick = { onDecide(HeldTransactionDecision.Different) },
                enabled = enabled,
                shapes = ButtonDefaults.shapes(),
                modifier = Modifier.weight(1f),
            ) { Text("Add as new") }
            Button(
                onClick = { onDecide(HeldTransactionDecision.Same(candidate.id)) },
                enabled = enabled,
                shapes = ButtonDefaults.shapes(),
                modifier = Modifier.weight(1f),
            ) { Text("Same transaction") }
        }
    }
}

@Composable
private fun UnroutedPayment(
    capture: NotificationCapture,
    onAssign: (String) -> Unit,
) {
    val context = LocalContext.current
    val accounts by produceState(emptyList<AccountListItem>()) { value = PaymentCapture.from(context).accounts() }
    val amount = capture.amount
    val currency = capture.currency

    Text(text = "Which account?", style = MaterialTheme.typography.headlineSmall)
    Spacer(Modifier.height(16.dp))
    ComparedTransaction(
        label = capture.appName,
        icon = "bell-ring",
        description = capture.description?.takeIf { it.isNotBlank() } ?: "Payment",
        detail = importDate(capture.postedAt),
        amount = if (amount != null && currency != null) Money.format(amount, currency, signed = true) else "",
    )
    Spacer(Modifier.height(16.dp))
    Text(
        text = "Sverto couldn't tell which account this payment was in. Choose one to add it there.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Spacer(Modifier.height(12.dp))
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        accounts.forEach { account ->
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHighest,
                modifier = Modifier.fillMaxWidth().clickable { onAssign(account.id) },
            ) {
                Text(
                    text = account.name,
                    style = MaterialTheme.typography.bodyLarge,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 14.dp),
                )
            }
        }
    }
}

@Composable
private fun CandidateOption(
    candidate: TransactionCandidate,
    selected: Boolean,
    enabled: Boolean,
    onSelect: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = if (selected) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surfaceContainerHighest,
        modifier =
            Modifier
                .fillMaxWidth()
                .selectable(selected = selected, enabled = enabled, role = Role.RadioButton, onClick = onSelect),
    ) {
        Row(modifier = Modifier.padding(horizontal = 4.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            RadioButton(selected = selected, onClick = null, enabled = enabled, modifier = Modifier.padding(horizontal = 8.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    text = candidate.description ?: "No description",
                    style = MaterialTheme.typography.bodyMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = candidate.detail(),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Spacer(Modifier.width(12.dp))
            Text(text = candidate.amountDisplay, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(end = 12.dp))
        }
    }
}

private fun TransactionCandidate.detail(): String = listOfNotNull(importDate(date), categoryName).joinToString(" · ")

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun FailedUpload(
    message: String?,
    onRetry: () -> Unit,
    onDismiss: () -> Unit,
) {
    Text(text = "Receipt couldn't be read", style = MaterialTheme.typography.headlineSmall)
    Spacer(Modifier.height(8.dp))
    Text(
        text = message ?: "Something went wrong while reading it.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Spacer(Modifier.height(20.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedButton(onClick = onDismiss, shapes = ButtonDefaults.shapes(), modifier = Modifier.weight(1f)) { Text("Dismiss") }
        Button(onClick = onRetry, shapes = ButtonDefaults.shapes(), modifier = Modifier.weight(1f)) { Text("Retry") }
    }
}

@Composable
internal fun ComparedTransaction(
    label: String,
    icon: String,
    description: String,
    detail: String,
    amount: String,
) {
    Column {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Spacer(Modifier.height(6.dp))
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            color = MaterialTheme.colorScheme.surfaceContainerHighest,
        ) {
            Row(
                modifier = Modifier.padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                LucideIcon(
                    name = icon,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp),
                )
                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = description,
                        style = MaterialTheme.typography.bodyMedium,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = detail,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Spacer(Modifier.width(12.dp))
                Text(
                    text = amount,
                    style = MaterialTheme.typography.bodyLarge,
                    maxLines = 1,
                )
            }
        }
    }
}
