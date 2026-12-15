package com.sverto.app.feature.transactions.review

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material3.Badge
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.sverto.app.core.Money
import com.sverto.app.core.icons.LucideIcon
import com.sverto.app.core.ui.RowDivider
import com.sverto.app.feature.connectors.CONNECTORS
import com.sverto.app.feature.imports.review.importDate
import com.sverto.app.feature.transactions.quickupload.QuickUploadStatus
import com.sverto.app.feature.transactions.quickupload.QuickUploadUiItem
import uniffi.sverto_core.HeldTransaction
import uniffi.sverto_core.NotificationCapture
import kotlin.math.roundToInt

const val REVIEW_BAND_KEY = "review_band"
private const val BAND_ROWS = 3
private val WaveAmplitude = 4.dp
private val WaveLength = 28.dp

sealed interface ReviewItem {
    val key: String

    data class Upload(
        val item: QuickUploadUiItem,
    ) : ReviewItem {
        override val key get() = "upload_${item.id}"
    }

    data class Held(
        val held: HeldTransaction,
    ) : ReviewItem {
        override val key get() = "held_${held.id}"
    }

    data class Unrouted(
        val capture: NotificationCapture,
    ) : ReviewItem {
        override val key get() = "unrouted_${capture.id}"
    }
}

fun reviewItems(
    uploads: List<QuickUploadUiItem>,
    held: List<HeldTransaction>,
    unrouted: List<NotificationCapture>,
): List<ReviewItem> = uploads.map(ReviewItem::Upload) + held.map(ReviewItem::Held) + unrouted.map(ReviewItem::Unrouted)

fun LazyListScope.reviewBand(
    items: List<ReviewItem>,
    onClick: (ReviewItem) -> Unit,
    onShowAll: () -> Unit,
) {
    if (items.isEmpty()) return
    item(key = REVIEW_BAND_KEY) {
        Column(
            modifier =
                Modifier
                    .fillMaxWidth()
                    .background(MaterialTheme.colorScheme.secondaryContainer, WavyBottomShape)
                    .padding(bottom = WaveAmplitude * 2 + 8.dp),
        ) {
            Row(
                modifier = Modifier.padding(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "To review",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.onSecondaryContainer,
                )
                Spacer(Modifier.width(8.dp))
                Badge(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                ) { Text("${items.size}") }
            }
            ReviewCard(items = items.take(BAND_ROWS), onClick = onClick)
            if (items.size > BAND_ROWS) {
                TextButton(
                    onClick = onShowAll,
                    modifier = Modifier.align(Alignment.CenterHorizontally),
                ) { Text("Show all (${items.size})") }
            }
        }
    }
}

@Composable
fun ReviewCard(
    items: List<ReviewItem>,
    onClick: (ReviewItem) -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surfaceBright,
        modifier = modifier.fillMaxWidth().padding(horizontal = 16.dp),
    ) {
        Column {
            items.forEachIndexed { index, item ->
                key(item.key) { ReviewRow(item = item, onClick = { onClick(item) }) }
                if (index < items.lastIndex) RowDivider()
            }
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun ReviewRow(
    item: ReviewItem,
    onClick: () -> Unit,
) {
    val text = item.text()
    val busy = item is ReviewItem.Upload && item.item.status in setOf(QuickUploadStatus.UPLOADING, QuickUploadStatus.PROCESSING)
    val queued = item is ReviewItem.Upload && item.item.status == QuickUploadStatus.QUEUED
    ListItem(
        modifier = if (busy || queued) Modifier else Modifier.clickable(onClick = onClick),
        colors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceBright),
        leadingContent = {
            LucideIcon(
                name =
                    when (item) {
                        is ReviewItem.Upload -> "receipt"
                        is ReviewItem.Held -> CONNECTORS.firstOrNull { it.kind == item.held.providerKind }?.icon ?: "landmark"
                        is ReviewItem.Unrouted -> "bell-ring"
                    },
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(24.dp),
            )
        },
        headlineContent = {
            Text(
                text = text.title,
                style = MaterialTheme.typography.bodyLarge,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        },
        supportingContent = {
            Text(
                text = text.detail,
                style = MaterialTheme.typography.bodySmall,
                color = if (text.isError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        },
        trailingContent = {
            when {
                busy -> LoadingIndicator(modifier = Modifier.size(24.dp))
                queued ->
                    Icon(
                        imageVector = Icons.Outlined.CloudOff,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                text.amount != null -> Text(text = text.amount, style = MaterialTheme.typography.bodyLarge)
            }
        },
    )
}

private class RowText(
    val title: String,
    val detail: String,
    val amount: String? = null,
    val isError: Boolean = false,
)

private fun ReviewItem.text(): RowText =
    when (this) {
        is ReviewItem.Upload -> item.text()
        is ReviewItem.Held -> held.text()
        is ReviewItem.Unrouted -> capture.text()
    }

private fun QuickUploadUiItem.text(): RowText =
    when (status) {
        QuickUploadStatus.QUEUED -> RowText("Receipt", "Waiting for connection")
        QuickUploadStatus.UPLOADING -> RowText("Receipt", "Uploading…")
        QuickUploadStatus.PROCESSING -> RowText("Receipt", "Reading receipt…")
        QuickUploadStatus.FAILED -> RowText("Receipt couldn't be read", errorMessage ?: "Tap to retry", isError = true)
        QuickUploadStatus.READY -> {
            val total = summary?.total
            RowText(
                title = summary?.description ?: "Receipt",
                detail = listOfNotNull("Receipt", readyDetail()).joinToString(" · "),
                amount = total?.let { Money.format(it, summary.ticker.orEmpty(), signed = true) },
            )
        }
    }

private fun QuickUploadUiItem.readyDetail(): String? {
    val summary = summary ?: return null
    if (proposalType != "transaction_group") return summary.date
    val lines = summary.lineCount.toInt()
    return listOfNotNull(if (lines == 1) "1 item" else "$lines items", summary.category).joinToString(" · ")
}

private fun NotificationCapture.text(): RowText {
    val amount = amount
    val currency = currency
    return RowText(
        title = description?.takeIf { it.isNotBlank() } ?: appName,
        detail = "$appName · Which account?",
        amount = if (amount != null && currency != null) Money.format(amount, currency, signed = true) else null,
    )
}

private fun HeldTransaction.text(): RowText {
    val detail =
        when {
            awaitingApproval -> "$accountName · Add this payment?"
            else -> candidateDetail()
        }
    return RowText(title = description, detail = detail, amount = amountDisplay)
}

private fun HeldTransaction.candidateDetail(): String =
    when (candidates.size) {
        0 -> "New · its match is gone"
        1 -> candidates.first().let { "Same as ${it.description ?: "a transaction"}, ${importDate(it.date)}?" }
        else -> "Already recorded? ${candidates.size} possible matches"
    }

private object WavyBottomShape : Shape {
    override fun createOutline(
        size: Size,
        layoutDirection: LayoutDirection,
        density: Density,
    ): Outline {
        val amplitude = with(density) { WaveAmplitude.toPx() }
        val waves = (size.width / with(density) { WaveLength.toPx() }).roundToInt().coerceAtLeast(1)
        val half = size.width / waves / 2
        val baseline = size.height - amplitude
        val path =
            Path().apply {
                moveTo(0f, 0f)
                lineTo(size.width, 0f)
                lineTo(size.width, baseline)
                var x = size.width
                var direction = 1f
                repeat(waves * 2) {
                    // A quadratic curve peaks halfway to its control point.
                    quadraticTo(x - half / 2, baseline + direction * amplitude * 2, x - half, baseline)
                    x -= half
                    direction = -direction
                }
                close()
            }
        return Outline.Generic(path)
    }
}
