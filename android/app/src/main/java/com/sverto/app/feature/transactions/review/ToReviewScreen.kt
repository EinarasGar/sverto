package com.sverto.app.feature.transactions.review

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MediumFlexibleTopAppBar
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.sverto.app.core.notifications.PaymentCapture
import com.sverto.app.feature.transactions.held.HeldTransactionsViewModel
import com.sverto.app.feature.transactions.quickupload.QuickUploadStatus
import com.sverto.app.feature.transactions.quickupload.QuickUploadUiItem

@OptIn(ExperimentalMaterial3Api::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
@Suppress("ViewModelForwarding")
fun ToReviewScreen(
    quickUploadItems: List<QuickUploadUiItem>,
    heldTransactionsViewModel: HeldTransactionsViewModel,
    onBack: () -> Unit,
    onOpenUpload: (QuickUploadUiItem) -> Unit,
    onRetryUpload: (String) -> Unit,
    onDismissUpload: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val heldState by heldTransactionsViewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val captureState by remember(context) { PaymentCapture.from(context).state }.collectAsStateWithLifecycle()
    val items =
        remember(quickUploadItems, heldState.items, captureState.needsAccount) {
            reviewItems(quickUploadItems, heldState.items, captureState.needsAccount)
        }
    var sheetItem by remember { mutableStateOf<ReviewItem?>(null) }
    val haptics = LocalHapticFeedback.current

    LifecycleResumeEffect(Unit) {
        heldTransactionsViewModel.load()
        onPauseOrDispose { }
    }
    LaunchedEffect(heldTransactionsViewModel) {
        heldTransactionsViewModel.decisionSucceeded.collect { succeeded ->
            haptics.performHapticFeedback(if (succeeded) HapticFeedbackType.Confirm else HapticFeedbackType.Reject)
        }
    }
    var hadItems by remember { mutableStateOf(false) }
    LaunchedEffect(items.isEmpty()) {
        if (items.isNotEmpty()) {
            hadItems = true
        } else if (hadItems) {
            onBack()
        }
    }

    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    Scaffold(
        modifier = modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        topBar = {
            MediumFlexibleTopAppBar(
                title = { Text("To review") },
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
    ) { padding ->
        LazyColumn(
            contentPadding = PaddingValues(top = 8.dp, bottom = 24.dp),
            modifier = Modifier.fillMaxSize().padding(padding),
        ) {
            item {
                ReviewCard(
                    items = items,
                    onClick = { item ->
                        if (item is ReviewItem.Upload && item.item.status == QuickUploadStatus.READY) {
                            onOpenUpload(item.item)
                        } else {
                            sheetItem = item
                        }
                    },
                )
            }
        }
    }

    sheetItem?.let { item ->
        ReviewSheet(
            item = item,
            heldState = heldState,
            onDecide = heldTransactionsViewModel::decide,
            onRetryUpload = onRetryUpload,
            onDismissUpload = onDismissUpload,
            onClose = { sheetItem = null },
        )
    }
}
