package com.sverto.app.feature.transactions.create

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sverto.app.core.ai.CategorySuggester
import com.sverto.app.core.ai.CategorySuggestionController
import com.sverto.app.core.ai.OnDeviceAiConsent
import com.sverto.app.core.ai.SuggestionState
import com.sverto.app.core.friendlyMessage
import com.sverto.app.feature.transactions.group.GroupTransactionItem
import com.sverto.app.feature.transactions.quickupload.LedgerMatches
import com.sverto.app.feature.transactions.quickupload.proposalToFormState
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uniffi.sverto_core.AccountItem
import uniffi.sverto_core.ApiException
import uniffi.sverto_core.AppStore
import uniffi.sverto_core.AssetItem
import uniffi.sverto_core.CategoryItem
import uniffi.sverto_core.CreateTransactionInput
import uniffi.sverto_core.EditableTransaction
import uniffi.sverto_core.QuickUploadReceipt
import uniffi.sverto_core.QuickUploadReceiptLine
import uniffi.sverto_core.TransactionListItem
import java.math.BigDecimal
import kotlin.math.abs

private const val TAG = "CreateTransactionVM"
private const val SEARCH_DEBOUNCE_MS = 300L
private const val DEFAULT_TYPE_KEY = "regular_transaction"

class CreateTransactionViewModel(
    private val store: AppStore,
    private val categorySuggester: CategorySuggester,
) : ViewModel() {
    private var initialized = false
    private var editTransactionId: String? = null

    private val _typeKey = MutableStateFlow(DEFAULT_TYPE_KEY)
    val typeKey: StateFlow<String> = _typeKey.asStateFlow()

    private val config: TransactionTypeConfig
        get() = getTransactionTypeConfig(_typeKey.value)

    fun changeType(newTypeKey: String) {
        val currentKey = _typeKey.value
        if (currentKey == newTypeKey) return
        val from = getTransactionTypeConfig(currentKey)
        val to = getTransactionTypeConfig(newTypeKey)
        _typeKey.value = newTypeKey
        suggestionController.reset()
        _formState.value = convertFormState(_formState.value, from, to)
    }

    private var groupTransactionCallback: ((GroupTransactionItem) -> Unit)? = null

    fun setGroupCallback(callback: ((GroupTransactionItem) -> Unit)?) {
        groupTransactionCallback = callback
    }

    private val _accounts = MutableStateFlow<List<AccountItem>>(emptyList())
    val accounts: StateFlow<List<AccountItem>> = _accounts.asStateFlow()

    private val _assetResults = MutableStateFlow<List<AssetItem>>(emptyList())
    val assetResults: StateFlow<List<AssetItem>> = _assetResults.asStateFlow()

    @Volatile
    private var allCategories: List<CategoryItem> = emptyList()
    private val _categoryResults = MutableStateFlow<List<CategoryItem>>(emptyList())
    val categoryResults: StateFlow<List<CategoryItem>> = _categoryResults.asStateFlow()

    private val _categoriesLoading = MutableStateFlow(false)
    val categoriesLoading: StateFlow<Boolean> = _categoriesLoading.asStateFlow()

    private val _formState = MutableStateFlow(TransactionFormState())
    val formState: StateFlow<TransactionFormState> = _formState.asStateFlow()

    private val _submitState = MutableStateFlow(SubmitState.IDLE)
    val submitState: StateFlow<SubmitState> = _submitState.asStateFlow()

    private val _submittedTransaction = MutableStateFlow<TransactionListItem?>(null)
    val submittedTransaction: StateFlow<TransactionListItem?> = _submittedTransaction.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    private val _quickUploadId = MutableStateFlow<String?>(null)
    val quickUploadId: StateFlow<String?> = _quickUploadId.asStateFlow()

    private val _ledgerMatches = MutableStateFlow(LedgerMatches())
    val ledgerMatches: StateFlow<LedgerMatches> =
        combine(_ledgerMatches, _typeKey) { matches, typeKey ->
            if (getTransactionTypeConfig(typeKey).apiType == "regular") matches else LedgerMatches()
        }.stateIn(viewModelScope, SharingStarted.Eagerly, LedgerMatches())

    private val _correctionState = MutableStateFlow(CorrectionState.IDLE)
    val correctionState: StateFlow<CorrectionState> = _correctionState.asStateFlow()

    private val _correctionTypeChange = MutableStateFlow<CorrectionTypeChange?>(null)
    val correctionTypeChange: StateFlow<CorrectionTypeChange?> = _correctionTypeChange.asStateFlow()

    private val _correctionBlockedByAiFeatures = MutableStateFlow<String?>(null)
    val correctionBlockedByAiFeatures: StateFlow<String?> = _correctionBlockedByAiFeatures.asStateFlow()

    private val _counterpartySuggestions = MutableStateFlow<List<String>>(emptyList())
    val counterpartySuggestions: StateFlow<List<String>> = _counterpartySuggestions.asStateFlow()

    private var assetSearchJob: Job? = null
    private var categorySearchJob: Job? = null
    private var counterpartySearchJob: Job? = null

    private val suggestionController =
        CategorySuggestionController(
            isAvailable = { categorySuggester.isAvailable() },
            loadCategories = { ensureCategories() },
            suggest = { description, categories -> categorySuggester.suggest(description, categories) },
        )
    val suggestionState: StateFlow<SuggestionState> = suggestionController.state

    init {
        viewModelScope.launch {
            categorySuggester.settings
                .map { it.consent }
                .distinctUntilChanged()
                .collect { consent ->
                    if (consent == OnDeviceAiConsent.ENABLED) {
                        categorySuggester.prefetch(viewModelScope)
                    } else {
                        suggestionController.reset()
                    }
                }
        }
    }

    private suspend fun ensureCategories(): List<CategoryItem> {
        if (allCategories.isEmpty()) {
            allCategories = store.getAllCategories()
        }
        return allCategories
    }

    fun onDescriptionCommitted() {
        viewModelScope.launch {
            val consent = categorySuggester.settings.value
            if (consent.consent != OnDeviceAiConsent.ENABLED) return@launch
            val committed = _formState.value.description
            val suggested = withContext(Dispatchers.IO) { suggestionController.suggestFor(committed) } ?: return@launch
            if (categorySuggester.settings.value !== consent) return@launch
            val fresh = _formState.value
            if (fresh.description != committed) return@launch
            if (fresh.categoryId == null || fresh.categoryFromAi) {
                _formState.update { state ->
                    if (state.description == committed && (state.categoryId == null || state.categoryFromAi)) {
                        state.copy(
                            categoryId = suggested.id,
                            categoryName = suggested.name,
                            categoryFromAi = true,
                        )
                    } else {
                        state
                    }
                }
            } else if (fresh.categoryId != suggested.id) {
                suggestionController.offer(suggested)
            }
        }
    }

    fun applySuggestion() {
        if (categorySuggester.settings.value.consent != OnDeviceAiConsent.ENABLED) return
        val category = suggestionController.takeSuggestion() ?: return
        _formState.update { state ->
            state.copy(
                categoryId = category.id,
                categoryName = category.name,
                categoryFromAi = true,
            )
        }
    }

    fun init(typeKey: String) {
        if (initialized) return
        initialized = true
        editTransactionId = null
        _typeKey.value = typeKey
        resetUiState()
        viewModelScope.launch(Dispatchers.IO) {
            try {
                _accounts.value = store.getAccountsList()
                _formState.value =
                    TransactionFormState(
                        date = System.currentTimeMillis() / 1000,
                        primaryEntry = EntryFormState(amount = primarySign(config).blankAmount),
                    )
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Init failed", e)
            }
        }
    }

    fun initForEdit(
        typeKey: String,
        transactionId: String,
    ) {
        if (initialized) return
        initialized = true
        editTransactionId = transactionId
        _typeKey.value = typeKey
        resetUiState()
        _isLoading.value = true
        _formState.value = TransactionFormState()

        viewModelScope.launch(Dispatchers.IO) {
            try {
                _accounts.value = store.getAccountsList()
                val editable = store.getEditableTransaction(transactionId)
                _typeKey.value = apiTypeToConfigKey(editable.typeKey)
                _formState.value = editable.toFormState(transactionId = transactionId)
                suggestionController.markCommitted(editable.description)
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Edit init failed", e)
                _errorMessage.value = e.message ?: "Unknown error"
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun initForGroupEdit(
        existingInput: CreateTransactionInput,
        displayData: GroupEditDisplayData,
    ) {
        if (initialized) return
        initialized = true
        editTransactionId = existingInput.transactionId
        _typeKey.value = apiTypeToConfigKey(existingInput.typeKey)
        resetUiState()
        _formState.value =
            TransactionFormState(
                transactionId = existingInput.transactionId,
                date = existingInput.date,
                description = existingInput.description.orEmpty(),
                counterparty = existingInput.counterparty.orEmpty(),
                categoryId = existingInput.categoryId,
                categoryName = displayData.categoryName,
                originAssetId = existingInput.originAssetId,
                originAssetDisplay = displayData.originAssetDisplay,
                primaryEntry =
                    EntryFormState(
                        entryId = existingInput.primaryEntryId,
                        accountId = existingInput.primaryAccountId,
                        accountName = displayData.primaryAccountName,
                        assetId = existingInput.primaryAssetId,
                        assetDisplay = displayData.primaryAssetDisplay,
                        amount = editableAmount(existingInput.primaryAmount),
                    ),
                secondaryEntry =
                    EntryFormState(
                        entryId = existingInput.secondaryEntryId,
                        accountId = existingInput.secondaryAccountId,
                        accountName = displayData.secondaryAccountName.orEmpty(),
                        assetId = existingInput.secondaryAssetId,
                        assetDisplay = displayData.secondaryAssetDisplay.orEmpty(),
                        amount = existingInput.secondaryAmount?.let(::editableAmount).orEmpty(),
                    ),
            )
        suggestionController.markCommitted(existingInput.description.orEmpty())
        viewModelScope.launch(Dispatchers.IO) {
            try {
                _accounts.value = store.getAccountsList()
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Group edit init failed", e)
            }
        }
    }

    fun initFromProposal(
        typeKey: String,
        quickUploadId: String,
    ) {
        if (initialized) return
        initialized = true
        editTransactionId = null
        _typeKey.value = typeKey
        resetUiState()
        _isLoading.value = true

        viewModelScope.launch(Dispatchers.IO) {
            try {
                _accounts.value = store.getAccountsList()
                val detail = store.getQuickUploadDetail(quickUploadId)
                val formState =
                    proposalToFormState(
                        detail.proposalData ?: "{}",
                        detail.lookupTables,
                    )
                loadLedgerMatches(quickUploadId)
                _formState.value = formState
                suggestionController.markCommitted(formState.description)
                _quickUploadId.value = quickUploadId
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Proposal init failed", e)
                _errorMessage.value = e.message ?: "Failed to load proposal"
            } finally {
                _isLoading.value = false
            }
        }
    }

    fun sendCorrection(message: String) {
        val uploadId = _quickUploadId.value ?: return
        _correctionState.value = CorrectionState.SENDING
        viewModelScope.launch(Dispatchers.IO) {
            try {
                val detail = store.sendQuickUploadCorrection(uploadId, message)
                if (detail.proposalType == "transaction_group") {
                    _correctionState.value = CorrectionState.IDLE
                    _correctionTypeChange.value = CorrectionTypeChange(uploadId, detail.proposalType!!)
                    return@launch
                }
                val corrected =
                    proposalToFormState(
                        detail.proposalData ?: "{}",
                        detail.lookupTables,
                    )
                _formState.value = corrected
                suggestionController.markCommitted(corrected.description)
                loadLedgerMatches(uploadId)
                _correctionState.value = CorrectionState.UPDATED
                delay(2000)
                _correctionState.value = CorrectionState.IDLE
            } catch (ignored: ApiException.AiFeaturesDisabled) {
                _correctionState.value = CorrectionState.IDLE
                _correctionBlockedByAiFeatures.value = message
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Correction failed", e)
                _correctionState.value = CorrectionState.IDLE
            }
        }
    }

    fun clearCorrectionBlockedByAiFeatures() {
        _correctionBlockedByAiFeatures.value = null
    }

    private suspend fun loadLedgerMatches(uploadId: String) {
        val candidates =
            try {
                store.getQuickUploadMatches(uploadId)
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Loading ledger matches failed", e)
                emptyList()
            }
        _ledgerMatches.update { it.replacedBy(candidates) }
    }

    fun showNextLedgerMatch() {
        _ledgerMatches.update { it.selectingNext() }
    }

    fun setMergeIntoLedgerMatch(merge: Boolean) {
        _ledgerMatches.update { it.copy(merge = merge) }
    }

    private fun resetUiState() {
        _submitState.value = SubmitState.IDLE
        _errorMessage.value = null
        _assetResults.value = emptyList()
        _categoryResults.value = emptyList()
        _counterpartySuggestions.value = emptyList()
        _submittedTransaction.value = null
        _isLoading.value = false
    }

    fun searchAssets(query: String) {
        assetSearchJob?.cancel()
        if (query.isBlank()) {
            _assetResults.value = emptyList()
            return
        }
        assetSearchJob =
            viewModelScope.launch(Dispatchers.IO) {
                delay(SEARCH_DEBOUNCE_MS)
                try {
                    _assetResults.value = store.searchAssets(query)
                } catch (
                    @Suppress("TooGenericExceptionCaught") e: Exception,
                ) {
                    Log.e(TAG, "Asset search failed", e)
                }
            }
    }

    fun searchCounterparties(query: String) {
        val typed = query.trim()
        _counterpartySuggestions.update { names -> names.filter { it.contains(typed, ignoreCase = true) } }
        counterpartySearchJob?.cancel()
        counterpartySearchJob =
            viewModelScope.launch(Dispatchers.IO) {
                delay(SEARCH_DEBOUNCE_MS)
                runCatching { store.searchCounterparties(typed) }
                    .onSuccess { _counterpartySuggestions.value = it }
                    .onFailure {
                        if (it is CancellationException) throw it
                        Log.e(TAG, "Counterparty search failed", it)
                        _counterpartySuggestions.value = emptyList()
                    }
            }
    }

    fun loadCategories() {
        categorySearchJob?.cancel()
        categorySearchJob =
            viewModelScope.launch(Dispatchers.IO) {
                _categoriesLoading.value = true
                try {
                    allCategories = store.getAllCategories()
                    _categoryResults.value = allCategories
                } catch (
                    @Suppress("TooGenericExceptionCaught") e: Exception,
                ) {
                    Log.e(TAG, "Loading categories failed", e)
                } finally {
                    _categoriesLoading.value = false
                }
            }
    }

    fun filterCategories(query: String) {
        _categoryResults.value =
            if (query.isBlank()) {
                allCategories
            } else {
                allCategories.filter { it.name.contains(query, ignoreCase = true) }
            }
    }

    fun updateDate(millis: Long) {
        _formState.value = _formState.value.copy(date = millis / 1000)
    }

    fun updateDescription(value: String) {
        suggestionController.onDescriptionChanged(value)
        _formState.value = _formState.value.copy(description = value)
    }

    fun updateCounterparty(value: String) {
        _formState.value = _formState.value.copy(counterparty = value)
    }

    fun selectCategory(item: CategoryItem) {
        suggestionController.reset()
        _formState.value =
            _formState.value.copy(
                categoryId = item.id,
                categoryName = item.name,
                categoryFromAi = false,
            )
        _categoryResults.value = emptyList()
    }

    fun selectOriginAsset(item: AssetItem) {
        _formState.value =
            _formState.value.copy(
                originAssetId = item.id,
                originAssetDisplay = item.display,
            )
        _assetResults.value = emptyList()
    }

    fun updatePrimaryAccount(item: AccountItem) {
        val state = _formState.value
        val withAccount =
            state.copy(
                primaryEntry =
                    state.primaryEntry.copy(
                        accountId = item.id,
                        accountName = item.name,
                    ),
            )
        _formState.value = applySuggestedCurrency(withAccount, item, AccountTarget.PRIMARY)
    }

    fun updatePrimaryAsset(item: AssetItem) {
        _formState.value =
            _formState.value.copy(
                primaryEntry =
                    _formState.value.primaryEntry.copy(
                        assetId = item.id,
                        assetDisplay = item.display,
                    ),
            )
        _assetResults.value = emptyList()
    }

    fun updatePrimaryAmount(value: String) {
        _formState.value =
            _formState.value.copy(
                primaryEntry = _formState.value.primaryEntry.copy(amount = value),
            )
    }

    fun updateSecondaryAccount(item: AccountItem) {
        val state = _formState.value
        val withAccount =
            state.copy(
                secondaryEntry =
                    state.secondaryEntry.copy(
                        accountId = item.id,
                        accountName = item.name,
                    ),
            )
        _formState.value = applySuggestedCurrency(withAccount, item, AccountTarget.SECONDARY)
    }

    fun updateSecondaryAsset(item: AssetItem) {
        _formState.value =
            _formState.value.copy(
                secondaryEntry =
                    _formState.value.secondaryEntry.copy(
                        assetId = item.id,
                        assetDisplay = item.display,
                    ),
            )
        _assetResults.value = emptyList()
    }

    fun updateSecondaryAmount(value: String) {
        _formState.value =
            _formState.value.copy(
                secondaryEntry = _formState.value.secondaryEntry.copy(amount = value),
            )
    }

    private enum class AccountTarget { PRIMARY, SECONDARY }

    private fun applySuggestedCurrency(
        state: TransactionFormState,
        item: AccountItem,
        target: AccountTarget,
    ): TransactionFormState {
        val currency = item.suggestedCurrency ?: return state
        return when (val mode = config.entryMode) {
            is EntryMode.Single ->
                if (mode.isCash && target == AccountTarget.PRIMARY) {
                    state.copy(primaryEntry = state.primaryEntry.withAsset(currency))
                } else {
                    state
                }
            is EntryMode.Dual -> {
                val fillsPrimary =
                    mode.primaryIsCash && (target == AccountTarget.PRIMARY || mode.sameAccount)
                val fillsSecondary =
                    mode.secondaryIsCash &&
                        (target == AccountTarget.SECONDARY || mode.sameAccount || mode.sameAsset)
                var next = state
                if (fillsPrimary) {
                    next = next.copy(primaryEntry = next.primaryEntry.withAsset(currency))
                }
                if (fillsSecondary && !mode.sameAsset) {
                    next = next.copy(secondaryEntry = next.secondaryEntry.withAsset(currency))
                }
                if (fillsSecondary && mode.sameAsset) {
                    next = next.copy(primaryEntry = next.primaryEntry.withAsset(currency))
                }
                next
            }
        }
    }

    fun submit() {
        val config = this.config
        val qId = _quickUploadId.value
        val mergeTargetId = ledgerMatches.value.mergeTargetId
        if (qId != null && mergeTargetId != null) {
            mergeIntoLedgerMatch(qId, mergeTargetId, config, _formState.value)
            return
        }
        val input = buildInput(config, _formState.value)
        if (input == null) {
            _errorMessage.value = "Missing required fields"
            return
        }

        val callback = groupTransactionCallback
        if (callback != null) {
            _submitState.value = SubmitState.SUBMITTING
            val state = _formState.value
            callback(
                GroupTransactionItem(
                    input = input,
                    descriptionDisplay =
                        state.description.ifBlank {
                            config.counterpartyDisplay(state.counterparty) ?: config.label
                        },
                    typeLabel = config.label,
                    amountDisplay = formatAmount(input),
                    accountName = state.primaryEntry.accountName,
                    assetDisplay = state.primaryEntry.assetDisplay,
                    categoryName = state.categoryName,
                ),
            )
            _submitState.value = SubmitState.SUCCESS
        } else {
            _submitState.value = SubmitState.SUBMITTING
            _errorMessage.value = null

            viewModelScope.launch(Dispatchers.IO) {
                try {
                    val transactionId = editTransactionId
                    _submittedTransaction.value =
                        if (transactionId == null) {
                            store.createIndividualTransaction(input)
                            null
                        } else {
                            store.updateIndividualTransaction(transactionId, input)
                        }
                    val qId = _quickUploadId.value
                    if (qId != null) {
                        store.completeQuickUpload(qId, true)
                        _quickUploadId.value = null
                    }
                    _submitState.value = SubmitState.SUCCESS
                } catch (
                    @Suppress("TooGenericExceptionCaught") e: Exception,
                ) {
                    Log.e(TAG, "Submit failed", e)
                    _errorMessage.value = e.message ?: "Unknown error"
                    _submitState.value = SubmitState.IDLE
                }
            }
        }
    }

    private fun mergeIntoLedgerMatch(
        uploadId: String,
        transactionId: String,
        config: TransactionTypeConfig,
        state: TransactionFormState,
    ) {
        val categoryId = state.categoryId
        if (categoryId == null) {
            _errorMessage.value = "Category is required"
            return
        }
        val date = state.date
        val amount = signedAmount(state.primaryEntry.amount, primarySign(config))
        if (date == null || amount == null) {
            _errorMessage.value = "Missing required fields"
            return
        }
        val description = state.description.ifBlank { null }
        val receipt =
            QuickUploadReceipt(
                date = date,
                description = description,
                categoryId = categoryId,
                lines = listOf(QuickUploadReceiptLine(description = description, categoryId = categoryId, amount = amount)),
            )
        _submitState.value = SubmitState.SUBMITTING
        _errorMessage.value = null

        viewModelScope.launch(Dispatchers.IO) {
            try {
                store.mergeQuickUpload(uploadId, transactionId, receipt)
                _submitState.value = SubmitState.SUCCESS
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.e(TAG, "Merge failed", e)
                _errorMessage.value = e.friendlyMessage()
                _submitState.value = SubmitState.IDLE
            }
        }
    }
}

private fun EditableTransaction.toFormState(transactionId: String? = null): TransactionFormState =
    TransactionFormState(
        transactionId = transactionId,
        date = date,
        description = description,
        counterparty = counterparty,
        categoryId = categoryId,
        categoryName = categoryName,
        originAssetId = originAssetId,
        originAssetDisplay = originAssetDisplay,
        primaryEntry =
            EntryFormState(
                entryId = primaryEntryId,
                accountId = primaryAccountId,
                accountName = primaryAccountName,
                assetId = primaryAssetId,
                assetDisplay = primaryAssetDisplay,
                amount = editableAmount(primaryAmount),
            ),
        secondaryEntry =
            EntryFormState(
                entryId = secondaryEntryId,
                accountId = secondaryAccountId,
                accountName = secondaryAccountName.orEmpty(),
                assetId = secondaryAssetId,
                assetDisplay = secondaryAssetDisplay.orEmpty(),
                amount = secondaryAmount?.let(::editableAmount).orEmpty(),
            ),
    )

private fun editableAmount(value: Double): String = BigDecimal.valueOf(value).stripTrailingZeros().toPlainString()

@Suppress("ReturnCount")
private fun buildInput(
    config: TransactionTypeConfig,
    state: TransactionFormState,
): CreateTransactionInput? {
    val date = state.date ?: return null
    val primaryAccountId = state.primaryEntry.accountId ?: return null
    val primaryAssetId = state.primaryEntry.assetId ?: return null
    val primaryAmount = signedAmount(state.primaryEntry.amount, primarySign(config)) ?: return null

    val secondaryAccountId: String?
    val secondaryAssetId: Int?
    val secondaryAmount: Double?
    when (val mode = config.entryMode) {
        is EntryMode.Single -> {
            secondaryAccountId = null
            secondaryAssetId = null
            secondaryAmount = null
        }
        is EntryMode.Dual -> {
            val secAccount =
                if (mode.sameAccount) primaryAccountId else state.secondaryEntry.accountId
            val secAsset =
                if (mode.sameAsset) primaryAssetId else state.secondaryEntry.assetId
            val secAmountRaw =
                if (mode.sharedAmount) state.primaryEntry.amount else state.secondaryEntry.amount
            val secAmt = signedAmount(secAmountRaw, mode.secondarySign)
            if (secAccount == null || secAsset == null || secAmt == null) return null
            secondaryAccountId = secAccount
            secondaryAssetId = secAsset
            secondaryAmount = secAmt
        }
    }

    return CreateTransactionInput(
        transactionId = state.transactionId,
        typeKey = config.apiType,
        date = date,
        primaryEntryId = state.primaryEntry.entryId,
        primaryAccountId = primaryAccountId,
        primaryAssetId = primaryAssetId,
        primaryAmount = primaryAmount,
        secondaryEntryId = state.secondaryEntry.entryId,
        secondaryAccountId = secondaryAccountId,
        secondaryAssetId = secondaryAssetId,
        secondaryAmount = secondaryAmount,
        originAssetId = state.originAssetId,
        categoryId = state.categoryId,
        description = state.description.ifBlank { null },
        counterparty = state.counterparty.trim().ifEmpty { null },
    )
}

private fun primarySign(config: TransactionTypeConfig): AmountSign =
    when (val mode = config.entryMode) {
        is EntryMode.Single -> mode.amountSign
        is EntryMode.Dual -> mode.primarySign
    }

private fun signedAmount(
    raw: String,
    sign: AmountSign,
): Double? {
    val parsed = raw.toDoubleOrNull() ?: return null
    return when (sign) {
        AmountSign.POSITIVE -> abs(parsed)
        AmountSign.NEGATIVE -> -abs(parsed)
        AmountSign.ANY -> parsed
    }
}

private fun formatAmount(input: CreateTransactionInput): String = editableAmount(input.primaryAmount)

private fun EntryFormState.withAsset(asset: AssetItem): EntryFormState =
    if (assetId != null) this else copy(assetId = asset.id, assetDisplay = asset.display)
