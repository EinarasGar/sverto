package com.sverto.app.feature.connectors

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.Build
import android.provider.Telephony
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.graphics.drawable.toBitmap
import androidx.core.net.toUri
import com.sverto.app.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.Locale

private const val ICON_PX = 96

data class LaunchableApp(
    val appId: String,
    val name: String,
)

/** Apps a person can open from the launcher, without SMS and messaging apps (personal messages, not payments). */
private fun launchableApps(context: Context): List<LaunchableApp> {
    val pm = context.packageManager
    val messaging =
        buildSet {
            Telephony.Sms.getDefaultSmsPackage(context)?.let(::add)
            pm.queryIntentActivities(Intent(Intent.ACTION_SENDTO, "smsto:".toUri()), 0).forEach {
                add(it.activityInfo.packageName)
            }
        }
    val apps =
        pm
            .queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .map { it.activityInfo.applicationInfo }
            .distinctBy { it.packageName }
            .filter { info ->
                info.packageName != context.packageName &&
                    info.packageName !in messaging &&
                    !(Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && info.category == ApplicationInfo.CATEGORY_SOCIAL)
            }.map { LaunchableApp(it.packageName, pm.getApplicationLabel(it).toString()) }
    // `adb shell cmd notification post` posts as the shell, which has no launcher entry.
    val testing = if (BuildConfig.DEBUG) listOf(LaunchableApp("com.android.shell", "Shell (testing)")) else emptyList()
    return (apps + testing).sortedBy { it.name.lowercase(Locale.getDefault()) }
}

@Composable
fun AppIcon(
    appId: String,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val icon by produceState<ImageBitmap?>(null, appId) {
        value =
            withContext(Dispatchers.IO) {
                runCatching {
                    context.packageManager
                        .getApplicationIcon(appId)
                        .toBitmap(ICON_PX, ICON_PX)
                        .asImageBitmap()
                }.getOrNull()
            }
    }
    Box(modifier.size(40.dp).clip(CircleShape)) {
        icon?.let { Image(bitmap = it, contentDescription = null, modifier = Modifier.size(40.dp)) }
            ?: ProviderAvatar(icon = "app-window", size = 40.dp, shape = CircleShape)
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun AppChooser(
    selected: Map<String, String>,
    onToggle: (LaunchableApp) -> Unit,
    modifier: Modifier = Modifier,
    contentPadding: PaddingValues = PaddingValues(0.dp),
) {
    val context = LocalContext.current
    val apps by produceState<List<LaunchableApp>?>(null) {
        value = withContext(Dispatchers.IO) { launchableApps(context) }
    }
    var query by rememberSaveable { mutableStateOf("") }
    val ordered = remember(apps) { apps.orEmpty().sortedByDescending { it.appId in selected } }
    val shown =
        remember(ordered, query) {
            ordered.filter { query.isBlank() || it.name.contains(query.trim(), ignoreCase = true) }
        }
    Column(modifier) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Search apps") },
            leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
            singleLine = true,
            shape = RoundedCornerShape(28.dp),
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
        )
        if (apps == null) {
            Box(Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) { LoadingIndicator() }
        }
        LazyColumn(contentPadding = contentPadding) {
            items(shown, key = { it.appId }) { app ->
                val checked = app.appId in selected
                ListItem(
                    modifier = Modifier.clickable { onToggle(app) },
                    colors = ListItemDefaults.colors(containerColor = MaterialTheme.colorScheme.surfaceContainer),
                    leadingContent = { AppIcon(app.appId) },
                    headlineContent = { Text(app.name) },
                    trailingContent = { Checkbox(checked = checked, onCheckedChange = { onToggle(app) }) },
                )
            }
        }
    }
}
