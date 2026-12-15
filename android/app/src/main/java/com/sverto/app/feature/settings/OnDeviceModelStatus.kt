package com.sverto.app.feature.settings

import android.text.format.Formatter
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sverto.app.core.ai.CategorySuggester
import com.sverto.app.core.ai.OnDeviceAiCopy
import com.sverto.app.core.ai.OnDeviceModelState

@Composable
fun OnDeviceModelStatus(
    categorySuggester: CategorySuggester,
    containerColor: Color,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val state by categorySuggester.modelState.collectAsStateWithLifecycle()
    LaunchedEffect(categorySuggester) { categorySuggester.refreshModelState() }

    val (headline, supporting, action) =
        when (val model = state) {
            OnDeviceModelState.NeedsDownload ->
                Triple(OnDeviceAiCopy.MODEL_NEEDED, OnDeviceAiCopy.MODEL_NEEDED_DETAIL, OnDeviceAiCopy.DOWNLOAD)
            OnDeviceModelState.DownloadFailed ->
                Triple(OnDeviceAiCopy.MODEL_FAILED, OnDeviceAiCopy.MODEL_FAILED_DETAIL, OnDeviceAiCopy.RETRY)
            OnDeviceModelState.Unsupported -> Triple(OnDeviceAiCopy.MODEL_UNSUPPORTED, null, null)
            is OnDeviceModelState.Downloading ->
                Triple(
                    OnDeviceAiCopy.MODEL_DOWNLOADING,
                    model.totalBytes.takeIf { it > 0 }?.let { total ->
                        "${Formatter.formatShortFileSize(context, model.downloadedBytes)} of " +
                            Formatter.formatShortFileSize(context, total)
                    },
                    null,
                )
            OnDeviceModelState.Ready, OnDeviceModelState.Unknown -> return
        }

    ListItem(
        modifier = modifier,
        colors = ListItemDefaults.colors(containerColor = containerColor),
        headlineContent = { Text(headline, style = MaterialTheme.typography.bodyLarge) },
        supportingContent = {
            Column {
                supporting?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                (state as? OnDeviceModelState.Downloading)?.let { model ->
                    Spacer(Modifier.height(8.dp))
                    if (model.totalBytes > 0) {
                        LinearProgressIndicator(
                            progress = { model.downloadedBytes.toFloat() / model.totalBytes },
                            modifier = Modifier.fillMaxWidth(),
                        )
                    } else {
                        LinearProgressIndicator(Modifier.fillMaxWidth())
                    }
                }
            }
        },
        trailingContent = action?.let { label -> { Button(onClick = categorySuggester::downloadModel) { Text(label) } } },
    )
}
