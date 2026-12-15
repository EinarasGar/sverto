package com.sverto.app.feature.transactions.review

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CloudUpload
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.sverto.app.core.notifications.PaymentCaptureState

const val PAYMENT_CAPTURE_STATUS_KEY = "payment_capture_status"

class PaymentCaptureStatus(
    val text: String,
    val reading: Boolean,
)

fun paymentCaptureStatus(state: PaymentCaptureState): PaymentCaptureStatus? =
    when {
        !state.enabled -> null
        state.readingOnDevice > 0 -> PaymentCaptureStatus("Reading ${paymentNotifications(state.readingOnDevice)}…", reading = true)
        state.waitingToUpload > 0 ->
            PaymentCaptureStatus("${paymentNotifications(state.waitingToUpload)} waiting to upload", reading = false)
        else -> null
    }

private fun paymentNotifications(count: Int): String = if (count == 1) "1 payment notification" else "$count payment notifications"

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
fun LazyListScope.paymentCaptureStatus(status: PaymentCaptureStatus?) {
    if (status == null) return
    item(key = PAYMENT_CAPTURE_STATUS_KEY) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = MaterialTheme.colorScheme.surfaceContainerHigh,
            modifier = Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 8.dp),
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (status.reading) {
                    LoadingIndicator(modifier = Modifier.size(24.dp))
                } else {
                    Icon(
                        Icons.Outlined.CloudUpload,
                        null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(24.dp),
                    )
                }
                Spacer(Modifier.width(12.dp))
                Text(
                    text = status.text,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}
