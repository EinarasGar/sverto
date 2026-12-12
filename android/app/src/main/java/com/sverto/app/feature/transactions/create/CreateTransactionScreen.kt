package com.sverto.app.feature.transactions.create

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.outlined.ArrowOutward
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExperimentalMaterial3ExpressiveApi
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LoadingIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MediumFlexibleTopAppBar
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.sverto.app.core.SvertoViewModelFactory
import com.sverto.app.core.ai.SuggestionState
import com.sverto.app.core.aifeatures.AiFeaturesGate
import com.sverto.app.feature.transactions.NewTransactionSheet
import com.sverto.app.feature.transactions.group.GroupTransactionItem
import com.sverto.app.feature.transactions.quickupload.DiscardReceiptAction
import com.sverto.app.feature.transactions.quickupload.LedgerMatchCard
import com.sverto.app.feature.transactions.quickupload.LedgerMatches
import uniffi.sverto_core.TransactionListItem

private enum class SearchTarget { PRIMARY_ASSET, SECONDARY_ASSET, ORIGIN_ASSET }

private sealed interface Scene {
    data object Form : Scene

    data class AssetSearch(
        val target: SearchTarget,
    ) : Scene

    data object CategorySearch : Scene
}

private fun assetSharedKey(target: SearchTarget): String =
    when (target) {
        SearchTarget.PRIMARY_ASSET -> "asset_field_primary"
        SearchTarget.SECONDARY_ASSET -> "asset_field_secondary"
        SearchTarget.ORIGIN_ASSET -> "asset_field_origin"
    }

@OptIn(
    ExperimentalMaterial3Api::class,
    ExperimentalMaterial3ExpressiveApi::class,
    ExperimentalSharedTransitionApi::class,
)
@Composable
@Suppress("LongMethod", "ParameterNaming")
fun CreateTransactionScreen(
    typeKey: String,
    onDiscard: () -> Unit,
    onSuccess: (TransactionListItem?) -> Unit,
    aiFeaturesGate: AiFeaturesGate,
    modifier: Modifier = Modifier,
    editTransactionId: String? = null,
    isGroupMode: Boolean = false,
    quickUploadId: String? = null,
    onDiscardReceipt: ((String) -> Unit)? = null,
    onGroupTransactionReady: ((GroupTransactionItem) -> Unit)? = null,
    onCorrectionTypeChanged: ((CorrectionTypeChange) -> Unit)? = null,
    viewModel: CreateTransactionViewModel = viewModel(factory = SvertoViewModelFactory),
) {
    val currentTypeKey by viewModel.typeKey.collectAsStateWithLifecycle()
    val config = remember(currentTypeKey) { getTransactionTypeConfig(currentTypeKey) }
    val formState by viewModel.formState.collectAsStateWithLifecycle()
    val accounts by viewModel.accounts.collectAsStateWithLifecycle()
    val assetResults by viewModel.assetResults.collectAsStateWithLifecycle()
    val categoryResults by viewModel.categoryResults.collectAsStateWithLifecycle()
    val categoriesLoading by viewModel.categoriesLoading.collectAsStateWithLifecycle()
    val counterpartySuggestions by viewModel.counterpartySuggestions.collectAsStateWithLifecycle()
    val suggestionState by viewModel.suggestionState.collectAsStateWithLifecycle()
    val submitState by viewModel.submitState.collectAsStateWithLifecycle()
    val submittedTransaction by viewModel.submittedTransaction.collectAsStateWithLifecycle()
    val isLoading by viewModel.isLoading.collectAsStateWithLifecycle()
    val errorMessage by viewModel.errorMessage.collectAsStateWithLifecycle()
    val ledgerMatches by viewModel.ledgerMatches.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    val currentOnSuccess by rememberUpdatedState(onSuccess)

    var scene by rememberSaveable(stateSaver = sceneSaver()) { mutableStateOf<Scene>(Scene.Form) }
    val formStateHolder = rememberSaveableStateHolder()
    var showAccountPicker by remember { mutableStateOf<AccountTarget?>(null) }
    var showTypePicker by remember { mutableStateOf(false) }
    val motionScheme = MaterialTheme.motionScheme

    LaunchedEffect(typeKey, editTransactionId, quickUploadId) {
        viewModel.setGroupCallback(onGroupTransactionReady)
        if (quickUploadId != null) {
            viewModel.initFromProposal(typeKey, quickUploadId)
        } else if (editTransactionId == null) {
            viewModel.init(typeKey)
        } else {
            viewModel.initForEdit(typeKey, editTransactionId)
        }
    }
    val haptics = LocalHapticFeedback.current
    LaunchedEffect(submitState) {
        if (submitState == SubmitState.SUCCESS) {
            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            currentOnSuccess(submittedTransaction)
        }
    }
    LaunchedEffect(errorMessage) {
        errorMessage?.let {
            haptics.performHapticFeedback(HapticFeedbackType.Reject)
            snackbarHostState.showSnackbar(it)
        }
    }

    val qUploadId by viewModel.quickUploadId.collectAsStateWithLifecycle()
    val receiptId = (qUploadId ?: quickUploadId).takeIf { !isGroupMode }
    val correctionState by viewModel.correctionState.collectAsStateWithLifecycle()
    val correctionTypeChange by viewModel.correctionTypeChange.collectAsStateWithLifecycle()

    LaunchedEffect(correctionTypeChange) {
        correctionTypeChange?.let { onCorrectionTypeChanged?.invoke(it) }
    }

    val correctionBlockedByAiFeatures by viewModel.correctionBlockedByAiFeatures.collectAsStateWithLifecycle()
    LaunchedEffect(correctionBlockedByAiFeatures) {
        correctionBlockedByAiFeatures?.let { message ->
            viewModel.clearCorrectionBlockedByAiFeatures()
            aiFeaturesGate.promptToEnable { viewModel.sendCorrection(message) }
        }
    }

    Box(modifier = modifier.fillMaxSize()) {
        SharedTransitionLayout(modifier = Modifier.fillMaxSize()) {
            val sharedScope = this
            AnimatedContent(
                targetState = scene,
                transitionSpec = {
                    fadeIn(animationSpec = motionScheme.defaultEffectsSpec()) togetherWith
                        fadeOut(animationSpec = motionScheme.defaultEffectsSpec())
                },
                label = "create_tx_scene",
            ) { current ->
                val avScope = this
                when (current) {
                    Scene.Form ->
                        formStateHolder.SaveableStateProvider("form") {
                            CreateTransactionForm(
                                config = config,
                                formState = formState,
                                submitState = submitState,
                                isEditMode = editTransactionId != null,
                                isGroupMode = isGroupMode,
                                quickUploadId = qUploadId ?: quickUploadId,
                                ledgerMatches = ledgerMatches,
                                correctionState = correctionState,
                                aiFeaturesGate = aiFeaturesGate,
                                snackbarHostState = snackbarHostState,
                                sharedScope = sharedScope,
                                animatedVisibilityScope = avScope,
                                onDiscard = onDiscard,
                                onDiscardReceipt =
                                    if (receiptId != null && onDiscardReceipt != null) {
                                        { onDiscardReceipt(receiptId) }
                                    } else {
                                        null
                                    },
                                onSubmit = { viewModel.submit() },
                                onPickType = { showTypePicker = true },
                                onSelectDate = viewModel::updateDate,
                                onPickPrimaryAccount = { showAccountPicker = AccountTarget.PRIMARY },
                                onPickSecondaryAccount = { showAccountPicker = AccountTarget.SECONDARY },
                                onPickPrimaryAsset = {
                                    viewModel.searchAssets("")
                                    scene = Scene.AssetSearch(SearchTarget.PRIMARY_ASSET)
                                },
                                onPickSecondaryAsset = {
                                    viewModel.searchAssets("")
                                    scene = Scene.AssetSearch(SearchTarget.SECONDARY_ASSET)
                                },
                                onPickOriginAsset = {
                                    viewModel.searchAssets("")
                                    scene = Scene.AssetSearch(SearchTarget.ORIGIN_ASSET)
                                },
                                onPickCategory = {
                                    viewModel.loadCategories()
                                    scene = Scene.CategorySearch
                                },
                                onChangePrimaryAmount = viewModel::updatePrimaryAmount,
                                onChangeSecondaryAmount = viewModel::updateSecondaryAmount,
                                onChangeDescription = viewModel::updateDescription,
                                onDescriptionCommit = viewModel::onDescriptionCommitted,
                                counterpartySuggestions = counterpartySuggestions,
                                onChangeCounterparty = viewModel::updateCounterparty,
                                onSearchCounterparties = viewModel::searchCounterparties,
                                suggestionState = suggestionState,
                                onApplySuggestion = viewModel::applySuggestion,
                                onSendCorrection = { viewModel.sendCorrection(it) },
                                onShowNextLedgerMatch = viewModel::showNextLedgerMatch,
                                onMergeIntoLedgerMatchChange = viewModel::setMergeIntoLedgerMatch,
                            )
                        }

                    is Scene.AssetSearch ->
                        with(sharedScope) {
                            AssetSearchScene(
                                sharedKey = assetSharedKey(current.target),
                                results = assetResults,
                                onQueryChange = viewModel::searchAssets,
                                onSelect = { asset ->
                                    when (current.target) {
                                        SearchTarget.PRIMARY_ASSET ->
                                            viewModel.updatePrimaryAsset(asset)
                                        SearchTarget.SECONDARY_ASSET ->
                                            viewModel.updateSecondaryAsset(asset)
                                        SearchTarget.ORIGIN_ASSET ->
                                            viewModel.selectOriginAsset(asset)
                                    }
                                    scene = Scene.Form
                                },
                                onBack = { scene = Scene.Form },
                                animatedVisibilityScope = avScope,
                            )
                        }

                    Scene.CategorySearch ->
                        with(sharedScope) {
                            CategorySearchScene(
                                sharedKey = CATEGORY_SHARED_KEY,
                                results = categoryResults,
                                loading = categoriesLoading,
                                onQueryChange = viewModel::filterCategories,
                                onSelect = { category ->
                                    viewModel.selectCategory(category)
                                    scene = Scene.Form
                                },
                                onBack = { scene = Scene.Form },
                                animatedVisibilityScope = avScope,
                            )
                        }
                }
            }
        }

        showAccountPicker?.let { target ->
            AccountPickerSheet(
                accounts = accounts,
                selectedAccountId =
                    when (target) {
                        AccountTarget.PRIMARY -> formState.primaryEntry.accountId
                        AccountTarget.SECONDARY -> formState.secondaryEntry.accountId
                    },
                onSelect = { account ->
                    when (target) {
                        AccountTarget.PRIMARY -> viewModel.updatePrimaryAccount(account)
                        AccountTarget.SECONDARY -> viewModel.updateSecondaryAccount(account)
                    }
                    showAccountPicker = null
                },
                onDismiss = { showAccountPicker = null },
            )
        }

        if (showTypePicker) {
            NewTransactionSheet(
                onDismiss = { showTypePicker = false },
                onSelectType = { newTypeKey ->
                    showTypePicker = false
                    viewModel.changeType(newTypeKey)
                },
                showGroupOption = false,
                title = "Change type",
                subtitle = "Pick a different transaction type",
                selectedTypeKey = currentTypeKey,
            )
        }

        if (isLoading) {
            Surface(
                color = MaterialTheme.colorScheme.surfaceContainer.copy(alpha = 0.92f),
                modifier = Modifier.fillMaxSize(),
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier.fillMaxSize(),
                ) {
                    LoadingIndicator()
                }
            }
        }
    }
}

private enum class AccountTarget { PRIMARY, SECONDARY }

@OptIn(
    ExperimentalMaterial3Api::class,
    ExperimentalMaterial3ExpressiveApi::class,
    ExperimentalSharedTransitionApi::class,
)
@Composable
@Suppress("LongParameterList", "LongMethod")
private fun CreateTransactionForm(
    config: TransactionTypeConfig,
    formState: TransactionFormState,
    submitState: SubmitState,
    isEditMode: Boolean,
    isGroupMode: Boolean,
    quickUploadId: String?,
    ledgerMatches: LedgerMatches,
    correctionState: CorrectionState,
    aiFeaturesGate: AiFeaturesGate,
    snackbarHostState: SnackbarHostState,
    sharedScope: SharedTransitionScope,
    animatedVisibilityScope: AnimatedVisibilityScope,
    onDiscard: () -> Unit,
    onDiscardReceipt: (() -> Unit)?,
    onSubmit: () -> Unit,
    onPickType: () -> Unit,
    onSelectDate: (Long) -> Unit,
    onPickPrimaryAccount: () -> Unit,
    onPickSecondaryAccount: () -> Unit,
    onPickPrimaryAsset: () -> Unit,
    onPickSecondaryAsset: () -> Unit,
    onPickOriginAsset: () -> Unit,
    onPickCategory: () -> Unit,
    onChangePrimaryAmount: (String) -> Unit,
    onChangeSecondaryAmount: (String) -> Unit,
    onChangeDescription: (String) -> Unit,
    onDescriptionCommit: () -> Unit,
    counterpartySuggestions: List<String>,
    onChangeCounterparty: (String) -> Unit,
    onSearchCounterparties: (String) -> Unit,
    suggestionState: SuggestionState,
    onApplySuggestion: () -> Unit,
    onSendCorrection: (String) -> Unit,
    onShowNextLedgerMatch: () -> Unit,
    onMergeIntoLedgerMatchChange: (Boolean) -> Unit,
) {
    val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    Scaffold(
        modifier =
            Modifier
                .fillMaxSize()
                .nestedScroll(scrollBehavior.nestedScrollConnection),
        topBar = {
            MediumFlexibleTopAppBar(
                navigationIcon = {
                    IconButton(onClick = onDiscard) {
                        Icon(Icons.Default.Close, contentDescription = "Discard")
                    }
                },
                title = {
                    TypeTitleButton(label = config.label, onClick = onPickType)
                },
                actions = {
                    if (onDiscardReceipt != null) DiscardReceiptAction(onConfirm = onDiscardReceipt)
                },
                colors =
                    TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surfaceContainer,
                        scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer,
                    ),
                scrollBehavior = scrollBehavior,
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            SaveBar(
                submitState = submitState,
                isEditMode = isEditMode,
                isGroupMode = isGroupMode,
                onSubmit = onSubmit,
            )
        },
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
    ) { padding ->
        Column(
            modifier =
                Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .padding(horizontal = 16.dp)
                    .verticalScroll(rememberScrollState()),
        ) {
            Spacer(Modifier.height(8.dp))

            LedgerMatchCard(
                matches = ledgerMatches,
                onShowNext = onShowNextLedgerMatch,
                onMergeChange = onMergeIntoLedgerMatchChange,
            )

            DateChip(
                dateEpochSeconds = formState.date,
                onSelectDate = onSelectDate,
            )

            Spacer(Modifier.height(16.dp))

            when (val mode = config.entryMode) {
                is EntryMode.Single ->
                    SingleEntrySections(
                        mode = mode,
                        counterpartyLabel = config.counterpartyLabel,
                        formState = formState,
                        sharedScope = sharedScope,
                        animatedVisibilityScope = animatedVisibilityScope,
                        onPickAccount = onPickPrimaryAccount,
                        onPickAsset = onPickPrimaryAsset,
                        onPickOriginAsset = onPickOriginAsset,
                        onPickCategory = onPickCategory,
                        onChangeAmount = onChangePrimaryAmount,
                        onChangeDescription = onChangeDescription,
                        onDescriptionCommit = onDescriptionCommit,
                        counterpartySuggestions = counterpartySuggestions,
                        onChangeCounterparty = onChangeCounterparty,
                        onSearchCounterparties = onSearchCounterparties,
                        suggestionState = suggestionState,
                        onApplySuggestion = onApplySuggestion,
                    )

                is EntryMode.Dual ->
                    DualEntrySections(
                        mode = mode,
                        formState = formState,
                        sharedScope = sharedScope,
                        animatedVisibilityScope = animatedVisibilityScope,
                        onPickPrimaryAccount = onPickPrimaryAccount,
                        onPickSecondaryAccount = onPickSecondaryAccount,
                        onPickPrimaryAsset = onPickPrimaryAsset,
                        onPickSecondaryAsset = onPickSecondaryAsset,
                        onChangePrimaryAmount = onChangePrimaryAmount,
                        onChangeSecondaryAmount = onChangeSecondaryAmount,
                    )
            }

            if (quickUploadId != null) {
                Spacer(Modifier.height(16.dp))
                CorrectionInput(
                    state = correctionState,
                    aiFeaturesGate = aiFeaturesGate,
                    onSend = onSendCorrection,
                )
            }

            Spacer(Modifier.height(24.dp))
        }
    }
}

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
@Suppress("LongParameterList")
private fun SingleEntrySections(
    mode: EntryMode.Single,
    counterpartyLabel: String?,
    formState: TransactionFormState,
    sharedScope: SharedTransitionScope,
    animatedVisibilityScope: AnimatedVisibilityScope,
    onPickAccount: () -> Unit,
    onPickAsset: () -> Unit,
    onPickOriginAsset: () -> Unit,
    onPickCategory: () -> Unit,
    onChangeAmount: (String) -> Unit,
    onChangeDescription: (String) -> Unit,
    onDescriptionCommit: () -> Unit,
    counterpartySuggestions: List<String>,
    onChangeCounterparty: (String) -> Unit,
    onSearchCounterparties: (String) -> Unit,
    suggestionState: SuggestionState,
    onApplySuggestion: () -> Unit,
) {
    HeroAmountInput(
        value = formState.primaryEntry.amount,
        onValueChange = onChangeAmount,
        sign = mode.amountSign,
        negativeLabel = mode.negativeLabel,
        positiveLabel = mode.positiveLabel,
    )

    Spacer(Modifier.height(16.dp))

    SectionCard(label = "Entry") {
        AccountPickerField(
            selectedName = formState.primaryEntry.accountName,
            onClick = onPickAccount,
            tint = MaterialTheme.colorScheme.primary,
        )
        Spacer(Modifier.height(8.dp))
        with(sharedScope) {
            AssetPickerField(
                selectedDisplay = formState.primaryEntry.assetDisplay,
                onClick = onPickAsset,
                tint = MaterialTheme.colorScheme.tertiary,
                modifier =
                    Modifier.sharedBounds(
                        sharedContentState =
                            rememberSharedContentState(
                                key = assetSharedKey(SearchTarget.PRIMARY_ASSET),
                            ),
                        animatedVisibilityScope = animatedVisibilityScope,
                    ),
            )
        }
    }

    if (counterpartyLabel != null) {
        SectionCard(label = "Details") {
            CounterpartyField(
                label = counterpartyLabel,
                value = formState.counterparty,
                suggestions = counterpartySuggestions,
                onValueChange = onChangeCounterparty,
                onSearch = onSearchCounterparties,
            )
        }
    }

    if (mode.hasOriginAsset || mode.hasCategory || mode.hasDescription) {
        SectionCard(label = "Details") {
            if (mode.hasOriginAsset) {
                with(sharedScope) {
                    AssetPickerField(
                        selectedDisplay = formState.originAssetDisplay,
                        onClick = onPickOriginAsset,
                        label = "Origin asset",
                        tint = MaterialTheme.colorScheme.tertiary,
                        modifier =
                            Modifier.sharedBounds(
                                sharedContentState =
                                    rememberSharedContentState(
                                        key = assetSharedKey(SearchTarget.ORIGIN_ASSET),
                                    ),
                                animatedVisibilityScope = animatedVisibilityScope,
                            ),
                    )
                    Spacer(Modifier.height(8.dp))
                }
            }
            if (mode.hasCategory) {
                with(sharedScope) {
                    CategoryPickerField(
                        selectedName = formState.categoryName,
                        onClick = onPickCategory,
                        aiLoading = suggestionState is SuggestionState.Loading,
                        aiFilled = formState.categoryFromAi,
                        modifier =
                            Modifier.sharedBounds(
                                sharedContentState =
                                    rememberSharedContentState(key = CATEGORY_SHARED_KEY),
                                animatedVisibilityScope = animatedVisibilityScope,
                            ),
                    )
                }
                (suggestionState as? SuggestionState.Suggested)?.let { suggested ->
                    Spacer(Modifier.height(4.dp))
                    CategorySuggestionOfferChip(
                        name = suggested.category.name,
                        onApply = onApplySuggestion,
                    )
                }
                Spacer(Modifier.height(8.dp))
            }
            if (mode.hasDescription) {
                DescriptionField(
                    value = formState.description,
                    onValueChange = onChangeDescription,
                    onCommit = onDescriptionCommit,
                )
            }
        }
    }
}

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
@Suppress("LongParameterList")
private fun DualEntrySections(
    mode: EntryMode.Dual,
    formState: TransactionFormState,
    sharedScope: SharedTransitionScope,
    animatedVisibilityScope: AnimatedVisibilityScope,
    onPickPrimaryAccount: () -> Unit,
    onPickSecondaryAccount: () -> Unit,
    onPickPrimaryAsset: () -> Unit,
    onPickSecondaryAsset: () -> Unit,
    onChangePrimaryAmount: (String) -> Unit,
    onChangeSecondaryAmount: (String) -> Unit,
) {
    if (mode.sameAccount) {
        SectionCard(label = "Account") {
            AccountPickerField(
                selectedName = formState.primaryEntry.accountName,
                onClick = onPickPrimaryAccount,
                tint = MaterialTheme.colorScheme.primary,
            )
        }
    }

    DirectionalPanel(
        label = mode.primaryLabel,
        sign = mode.primarySign,
        variant = PanelVariant.PRIMARY,
    ) {
        if (!mode.sameAccount) {
            AccountPickerField(
                selectedName = formState.primaryEntry.accountName,
                onClick = onPickPrimaryAccount,
                tint = MaterialTheme.colorScheme.primary,
            )
            Spacer(Modifier.height(8.dp))
        }
        with(sharedScope) {
            AssetPickerField(
                selectedDisplay = formState.primaryEntry.assetDisplay,
                onClick = onPickPrimaryAsset,
                tint = MaterialTheme.colorScheme.tertiary,
                modifier =
                    Modifier.sharedBounds(
                        sharedContentState =
                            rememberSharedContentState(
                                key = assetSharedKey(SearchTarget.PRIMARY_ASSET),
                            ),
                        animatedVisibilityScope = animatedVisibilityScope,
                    ),
            )
        }
        Spacer(Modifier.height(8.dp))
        PanelAmountField(
            value = formState.primaryEntry.amount,
            onValueChange = onChangePrimaryAmount,
            sign = mode.primarySign,
            label = mode.primaryAmountLabel,
        )
    }

    SwapGlyph()

    val secondaryEntry =
        if (mode.sameAccount) {
            formState.secondaryEntry.copy(
                accountId = formState.primaryEntry.accountId,
                accountName = formState.primaryEntry.accountName,
            )
        } else {
            formState.secondaryEntry
        }

    DirectionalPanel(
        label = mode.secondaryLabel,
        sign = mode.secondarySign,
        variant = PanelVariant.TERTIARY,
    ) {
        if (!mode.sameAccount) {
            AccountPickerField(
                selectedName = secondaryEntry.accountName,
                onClick = onPickSecondaryAccount,
                tint = MaterialTheme.colorScheme.primary,
            )
        }
        if (!mode.sameAsset) {
            if (!mode.sameAccount) {
                Spacer(Modifier.height(8.dp))
            }
            with(sharedScope) {
                AssetPickerField(
                    selectedDisplay = secondaryEntry.assetDisplay,
                    onClick = onPickSecondaryAsset,
                    tint = MaterialTheme.colorScheme.tertiary,
                    modifier =
                        Modifier.sharedBounds(
                            sharedContentState =
                                rememberSharedContentState(
                                    key = assetSharedKey(SearchTarget.SECONDARY_ASSET),
                                ),
                            animatedVisibilityScope = animatedVisibilityScope,
                        ),
                )
            }
        }
        if (!mode.sharedAmount) {
            if (!mode.sameAccount || !mode.sameAsset) {
                Spacer(Modifier.height(8.dp))
            }
            PanelAmountField(
                value = secondaryEntry.amount,
                onValueChange = onChangeSecondaryAmount,
                sign = mode.secondarySign,
                label = mode.secondaryAmountLabel,
            )
        }
    }
}

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
private fun SaveBar(
    submitState: SubmitState,
    isEditMode: Boolean,
    isGroupMode: Boolean = false,
    onSubmit: () -> Unit,
) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainer,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Box(
            modifier =
                Modifier
                    .fillMaxWidth()
                    .imePadding()
                    .navigationBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
        ) {
            val submitting = submitState == SubmitState.SUBMITTING
            Button(
                onClick = onSubmit,
                enabled = !submitting,
                shapes = ButtonDefaults.shapes(shape = MaterialTheme.shapes.extraLarge),
                colors =
                    ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary,
                    ),
                contentPadding = PaddingValues(vertical = 16.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center,
                ) {
                    if (submitting) {
                        LoadingIndicator(modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(12.dp))
                        Text(
                            text = if (isEditMode) "Updating..." else "Saving...",
                            style = MaterialTheme.typography.titleMedium,
                        )
                    } else {
                        Icon(
                            imageVector = Icons.Outlined.ArrowOutward,
                            contentDescription = null,
                        )
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text =
                                when {
                                    isGroupMode && isEditMode -> "Update"
                                    isGroupMode -> "Add to Group"
                                    isEditMode -> "Update transaction"
                                    else -> "Save transaction"
                                },
                            style = MaterialTheme.typography.titleMedium,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TypeTitleButton(
    label: String,
    onClick: () -> Unit,
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier =
            Modifier
                .clip(MaterialTheme.shapes.medium)
                .clickable(onClick = onClick)
                .semantics {
                    role = Role.Button
                    onClick(label = "Change transaction type", action = null)
                }.minimumInteractiveComponentSize()
                .padding(horizontal = 8.dp, vertical = 4.dp),
    ) {
        Text(text = label, fontWeight = FontWeight.SemiBold)
        Spacer(Modifier.width(4.dp))
        Icon(
            imageVector = Icons.Default.ArrowDropDown,
            contentDescription = null,
        )
    }
}

private fun sceneSaver() =
    Saver<Scene, String>(
        save = { scene ->
            when (scene) {
                Scene.Form -> "form"
                is Scene.AssetSearch -> "asset:${scene.target.name}"
                Scene.CategorySearch -> "category"
            }
        },
        restore = { stored ->
            when {
                stored == "form" -> Scene.Form
                stored.startsWith("asset:") ->
                    Scene.AssetSearch(SearchTarget.valueOf(stored.removePrefix("asset:")))
                stored == "category" -> Scene.CategorySearch
                else -> Scene.Form
            }
        },
    )
