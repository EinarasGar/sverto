package com.sverto.app.feature.accounts

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MediumFlexibleTopAppBar
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.sverto.app.core.Money
import com.sverto.app.core.SvertoViewModelFactory
import com.sverto.app.core.ui.RowDivider
import com.sverto.app.feature.accounts.components.HoldingRow
import com.sverto.app.feature.accounts.components.MetricItem
import com.sverto.app.feature.accounts.components.MetricsGrid
import com.sverto.app.feature.accounts.components.isInvestmentAccountType
import com.sverto.app.feature.connectors.TransientKeySheet
import com.sverto.app.feature.connectors.relativeTime
import com.sverto.app.feature.portfolio.ChartPoint
import com.sverto.app.feature.portfolio.CurrencyBalanceRow
import com.sverto.app.feature.portfolio.PortfolioChart
import com.sverto.app.feature.portfolio.TimePeriod
import com.sverto.app.feature.portfolio.isCurrencyAssetType
import com.sverto.app.feature.transactions.TransactionAmount
import com.sverto.app.feature.transactions.TransactionGlyph
import kotlinx.coroutines.launch
import uniffi.sverto_core.TransactionListItem
import uniffi.sverto_core.TransactionVisibility

@Suppress("LongMethod")
@OptIn(ExperimentalMaterial3Api::class, ExperimentalSharedTransitionApi::class, ExperimentalMaterial3ExpressiveApi::class)
@Composable
fun AccountDetailScreen(
    accountId: String,
    accountName: String,
    accountTypeId: Int,
    showBack: Boolean,
    onBack: () -> Unit,
    onHoldingClick: (String, Int) -> Unit,
    onBalanceClick: (Int) -> Unit,
    onViewAllTransactions: () -> Unit,
    onTransactionClick: (TransactionListItem) -> Unit,
    onEdit: (String) -> Unit,
    onDelete: (String) -> Unit,
    sharedTransitionScope: SharedTransitionScope,
    animatedVisibilityScope: AnimatedVisibilityScope,
    modifier: Modifier = Modifier,
    viewModel: AccountDetailViewModel = viewModel(factory = SvertoViewModelFactory),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val syncState by viewModel.syncState.collectAsStateWithLifecycle()
    val hidden by viewModel.hidden.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()

    LaunchedEffect(accountId) {
        viewModel.load(accountId, accountName, accountTypeId)
        viewModel.loadSyncInfo(accountId)
        viewModel.loadHidden(accountId)
    }

    val snackbarHostState = remember { SnackbarHostState() }
    LaunchedEffect(syncState.message) {
        syncState.message?.let {
            snackbarHostState.showSnackbar(it)
            viewModel.consumeSyncMessage()
        }
    }

    val showsInvestmentView = isInvestmentAccountType(accountTypeId)

    var menuOpen by remember { mutableStateOf(false) }

    // Convert chart data from UniFFI to portfolio ChartPoint
    val chartData: Map<TimePeriod, List<ChartPoint>> =
        state.chartData.associate { periodData ->
            val period =
                TimePeriod.entries.find { it.apiRange == periodData.period.lowercase() }
                    ?: return@associate TimePeriod.MONTH to emptyList()
            val points = periodData.points.map { ChartPoint(date = it.timestamp, value = it.value) }
            period to points
        }

    val holdings = state.holdings.filterNot { isCurrencyAssetType(it.assetTypeId) }
    val balances = state.balances
    val showsBalances = if (showsInvestmentView) balances.isNotEmpty() else balances.size > 1
    val transactions = state.recentTransactions

    val listState = rememberLazyListState()
    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    Scaffold(
        modifier = modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            MediumFlexibleTopAppBar(
                title = { Text(accountName) },
                navigationIcon = {
                    if (showBack) {
                        IconButton(onClick = onBack) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Back",
                            )
                        }
                    }
                },
                actions = {
                    IconButton(onClick = { menuOpen = !menuOpen }) {
                        Icon(
                            imageVector = Icons.Filled.MoreVert,
                            contentDescription = "More options",
                        )
                    }
                    DropdownMenu(
                        expanded = menuOpen,
                        onDismissRequest = { menuOpen = false },
                    ) {
                        DropdownMenuItem(
                            text = { Text("Edit") },
                            onClick = {
                                menuOpen = false
                                onEdit(accountId)
                            },
                        )
                        if (syncState.targets.isNotEmpty()) {
                            DropdownMenuItem(
                                text = { Text(if (syncState.syncing) "Syncing…" else "Sync") },
                                enabled = !syncState.syncing,
                                onClick = {
                                    menuOpen = false
                                    viewModel.sync(accountId)
                                },
                            )
                        }
                        hidden?.let { isHidden ->
                            DropdownMenuItem(
                                text = { Text(if (isHidden) "Show account" else "Hide account") },
                                onClick = {
                                    menuOpen = false
                                    scope.launch {
                                        val message =
                                            if (!viewModel.setHidden(accountId, !isHidden)) {
                                                "Couldn't update the account"
                                            } else if (isHidden) {
                                                "Account shown in your accounts list"
                                            } else {
                                                "Account hidden from your accounts list"
                                            }
                                        snackbarHostState.showSnackbar(message)
                                    }
                                },
                            )
                        }
                        DropdownMenuItem(
                            text = { Text("Delete account", color = MaterialTheme.colorScheme.error) },
                            onClick = {
                                menuOpen = false
                                onDelete(accountId)
                            },
                        )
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
        when {
            state.isLoading -> {
                Box(
                    modifier =
                        Modifier
                            .fillMaxSize()
                            .padding(padding),
                    contentAlignment = Alignment.Center,
                ) {
                    LoadingIndicator()
                }
            }
            state.error != null -> {
                Box(
                    modifier =
                        Modifier
                            .fillMaxSize()
                            .padding(padding),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = "Error: ${state.error}",
                        color = MaterialTheme.colorScheme.error,
                    )
                }
            }
            else -> {
                with(sharedTransitionScope) {
                    LazyColumn(
                        state = listState,
                        modifier =
                            Modifier
                                .fillMaxSize()
                                .padding(padding)
                                .padding(horizontal = 16.dp),
                    ) {
                        item(key = "chart") {
                            if (chartData.isNotEmpty()) {
                                Column(modifier = Modifier.animateItem()) {
                                    PortfolioChart(portfolioData = chartData, currencyTicker = state.baseTicker)
                                    Spacer(modifier = Modifier.height(24.dp))
                                }
                            }
                        }

                        if (showsInvestmentView) {
                            item(key = "investment_summary") {
                                Column(modifier = Modifier.animateItem()) {
                                    Text(
                                        text = "Investment Summary",
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    Spacer(modifier = Modifier.height(12.dp))

                                    val pnlColor =
                                        if (state.unrealizedGains >= 0) {
                                            MaterialTheme.colorScheme.primary
                                        } else {
                                            MaterialTheme.colorScheme.error
                                        }
                                    MetricsGrid(
                                        items =
                                            listOf(
                                                MetricItem(
                                                    label = "Total Value",
                                                    value = Money.format(state.totalValue, state.baseTicker),
                                                ),
                                                MetricItem(
                                                    label = "Cost Basis",
                                                    value = Money.format(state.totalCostBasis, state.baseTicker),
                                                ),
                                                MetricItem(
                                                    label = "Unrealized P&L",
                                                    value = Money.format(state.unrealizedGains, state.baseTicker, signed = true),
                                                    valueColor = pnlColor,
                                                ),
                                                MetricItem(
                                                    label = "Total Fees",
                                                    value = Money.format(state.totalFees, state.baseTicker),
                                                ),
                                            ),
                                    )
                                    Spacer(modifier = Modifier.height(24.dp))
                                }
                            }
                        }

                        if (showsBalances) {
                            item(key = "balances") {
                                Column(modifier = Modifier.animateItem()) {
                                    Text(
                                        text = if (showsInvestmentView) "Cash" else "Balances",
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    Spacer(modifier = Modifier.height(12.dp))

                                    Surface(
                                        shape = RoundedCornerShape(20.dp),
                                        color = MaterialTheme.colorScheme.surfaceBright,
                                    ) {
                                        Column {
                                            balances.forEachIndexed { index, balance ->
                                                CurrencyBalanceRow(
                                                    balance = balance,
                                                    baseTicker = state.baseTicker,
                                                    onClick = { onBalanceClick(balance.assetId) },
                                                )
                                                if (index < balances.lastIndex) {
                                                    RowDivider()
                                                }
                                            }
                                        }
                                    }
                                    Spacer(modifier = Modifier.height(24.dp))
                                }
                            }
                        }

                        if (showsInvestmentView) {
                            item(key = "holdings") {
                                Column(modifier = Modifier.animateItem()) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            text = "Holdings",
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = FontWeight.SemiBold,
                                        )
                                        Text(
                                            text = "${holdings.size} assets",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(12.dp))

                                    Surface(
                                        shape = RoundedCornerShape(20.dp),
                                        color = MaterialTheme.colorScheme.surfaceBright,
                                    ) {
                                        Column {
                                            holdings.forEachIndexed { index, holding ->
                                                HoldingRow(
                                                    holding = holding,
                                                    baseTicker = state.baseTicker,
                                                    onClick = { onHoldingClick(accountId, holding.assetId) },
                                                )
                                                if (index < holdings.size - 1) {
                                                    RowDivider()
                                                }
                                            }
                                        }
                                    }
                                    Spacer(modifier = Modifier.height(24.dp))
                                }
                            }
                        }

                        item(key = "transactions") {
                            Column(modifier = Modifier.animateItem()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = "Transactions",
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.weight(1f),
                                    )
                                    syncState.lastSyncAt?.let {
                                        Text(
                                            text = "Last synced ${relativeTime(it)}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                }
                                Spacer(modifier = Modifier.height(8.dp))

                                Surface(
                                    shape = RoundedCornerShape(20.dp),
                                    color = MaterialTheme.colorScheme.surfaceBright,
                                ) {
                                    Column {
                                        transactions.forEachIndexed { index, tx ->
                                            val subtitle = tx.categoryName.ifEmpty { tx.typeLabel }
                                            ListItem(
                                                modifier =
                                                    Modifier
                                                        .sharedBounds(
                                                            sharedContentState = rememberSharedContentState(key = "tx_${tx.id}"),
                                                            animatedVisibilityScope = animatedVisibilityScope,
                                                        ).clickable { onTransactionClick(tx) }
                                                        .alpha(if (tx.visibility == TransactionVisibility.GHOST) 0.55f else 1f),
                                                leadingContent = {
                                                    TransactionGlyph(
                                                        transaction = tx,
                                                        modifier = Modifier.size(24.dp),
                                                    )
                                                },
                                                headlineContent = {
                                                    Text(
                                                        text = tx.description,
                                                        style = MaterialTheme.typography.bodyLarge,
                                                        maxLines = 1,
                                                        overflow = TextOverflow.Ellipsis,
                                                    )
                                                },
                                                supportingContent = {
                                                    if (subtitle.isNotEmpty()) {
                                                        Text(
                                                            text = subtitle,
                                                            style = MaterialTheme.typography.bodySmall,
                                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis,
                                                        )
                                                    }
                                                },
                                                trailingContent = {
                                                    TransactionAmount(transaction = tx)
                                                },
                                                colors =
                                                    ListItemDefaults.colors(
                                                        containerColor = MaterialTheme.colorScheme.surfaceBright,
                                                    ),
                                            )
                                            if (index < transactions.size - 1) {
                                                RowDivider()
                                            }
                                        }
                                        RowDivider()
                                        TextButton(
                                            onClick = onViewAllTransactions,
                                            modifier = Modifier.fillMaxWidth(),
                                        ) {
                                            Text("View more transactions")
                                        }
                                    }
                                }
                            }
                        }

                        item(key = "bottom_spacer") {
                            Spacer(modifier = Modifier.height(24.dp))
                        }
                    }
                }
            }
        }

        syncState.promptConnectionId?.let { connectionId ->
            TransientKeySheet(
                onSave = { key -> viewModel.saveTransientKey(connectionId, key, accountId) },
                onDismiss = { viewModel.dismissKeyPrompt() },
            )
        }
    }
}
