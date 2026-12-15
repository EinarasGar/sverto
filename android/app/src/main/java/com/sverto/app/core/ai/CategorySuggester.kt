package com.sverto.app.core.ai

import android.content.Context
import android.os.Build
import android.util.Log
import com.google.mlkit.common.MlKit
import com.google.mlkit.genai.common.DownloadStatus
import com.google.mlkit.genai.common.ExperimentalGenAiApi
import com.google.mlkit.genai.common.FeatureStatus
import com.google.mlkit.genai.common.GenAiException
import com.google.mlkit.genai.prompt.Feature
import com.google.mlkit.genai.prompt.GenerateContentRequest
import com.google.mlkit.genai.prompt.Generation
import com.google.mlkit.genai.prompt.GenerativeModel
import com.google.mlkit.genai.prompt.TextPart
import com.google.mlkit.genai.prompt.generateTypedContentRequest
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.cancel
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import uniffi.sverto_core.CategoryItem
import kotlin.coroutines.cancellation.CancellationException
import kotlin.reflect.KClass

private const val TAG = "CategorySuggester"
private const val INFERENCE_TIMEOUT_MS = 10_000L
private const val MIN_SDK_FOR_ML_KIT = 26
private val UNREADABLE_STRUCTURED_OUTPUT =
    setOf(
        GenAiException.ErrorCode.STRUCTURED_OUTPUT_RESPONSE_ERROR,
        GenAiException.ErrorCode.STRUCTURED_OUTPUT_MAX_TOKENS_ERROR,
    )

class CategorySuggester(
    context: Context,
) {
    private val appContext = context.applicationContext
    private val preferences = OnDeviceAiPreferences(appContext)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val _settings = MutableStateFlow(OnDeviceAiSettings())
    val settings: StateFlow<OnDeviceAiSettings> = _settings.asStateFlow()
    private val _modelState = MutableStateFlow<OnDeviceModelState>(OnDeviceModelState.Unknown)
    val modelState: StateFlow<OnDeviceModelState> = _modelState.asStateFlow()

    private var sessionScope: CoroutineScope? = null
    private var model: GenerativeModel? = null
    private var sdkInitialized = false
    private var structuredOutput: Boolean? = null

    init {
        scope.launch {
            try {
                val enabled = preferences.isEnabled()
                if (enabled) sessionScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
                _settings.value =
                    OnDeviceAiSettings(
                        consent = if (enabled) OnDeviceAiConsent.ENABLED else OnDeviceAiConsent.DISABLED,
                    )
                if (enabled) refreshModelState()
            } catch (e: CancellationException) {
                throw e
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.w(TAG, "Could not read on-device AI preference", e)
                _settings.value =
                    OnDeviceAiSettings(
                        consent = OnDeviceAiConsent.DISABLED,
                        errorMessage = "Could not read this device's preference. On-device AI is off.",
                    )
            }
        }
    }

    fun setEnabled(enabled: Boolean) {
        scope.launch {
            if (_settings.value.saving || _settings.value.consent == OnDeviceAiConsent.LOADING) return@launch
            _settings.value =
                _settings.value.copy(
                    consent = if (enabled) _settings.value.consent else OnDeviceAiConsent.DISABLED,
                    saving = true,
                    errorMessage = null,
                )
            if (!enabled) closeSession()
            try {
                preferences.setEnabled(enabled)
                if (enabled) sessionScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
                _settings.value =
                    OnDeviceAiSettings(
                        consent = if (enabled) OnDeviceAiConsent.ENABLED else OnDeviceAiConsent.DISABLED,
                    )
            } catch (e: CancellationException) {
                throw e
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                closeSession()
                Log.w(TAG, "Could not save on-device AI preference", e)
                _settings.value =
                    OnDeviceAiSettings(
                        consent = OnDeviceAiConsent.DISABLED,
                        errorMessage = "Could not save your choice. On-device AI is off for now. Please try again.",
                    )
            }
        }
    }

    private fun closeSession() {
        sessionScope?.cancel()
        sessionScope = null
        val previousModel = model
        model = null
        _modelState.value = OnDeviceModelState.Unknown
        try {
            previousModel?.close()
        } catch (
            @Suppress("TooGenericExceptionCaught") e: Exception,
        ) {
            Log.w(TAG, "Could not release category suggestion model", e)
        }
    }

    private suspend fun <T> withModel(block: suspend (GenerativeModel) -> T): T? =
        withContext(Dispatchers.Main.immediate) {
            if (Build.VERSION.SDK_INT < MIN_SDK_FOR_ML_KIT) return@withContext null
            if (_settings.value.consent != OnDeviceAiConsent.ENABLED) return@withContext null
            val activeScope = sessionScope ?: return@withContext null
            try {
                val activeModel =
                    model ?: run {
                        if (!sdkInitialized) {
                            MlKit.initialize(appContext)
                            sdkInitialized = true
                        }
                        Generation.getClient().also { model = it }
                    }
                val operation = activeScope.async(start = CoroutineStart.UNDISPATCHED) { block(activeModel) }
                try {
                    operation.await().takeIf { sessionScope === activeScope }
                } finally {
                    operation.cancel()
                }
            } catch (e: CancellationException) {
                throw e
            } catch (
                @Suppress("TooGenericExceptionCaught") e: Exception,
            ) {
                Log.w(TAG, "Category suggestion unavailable", e)
                null
            }
        }

    suspend fun isAvailable(): Boolean = refreshModelState() == OnDeviceModelState.Ready

    suspend fun refreshModelState(): OnDeviceModelState {
        val known = _modelState.value
        if (known == OnDeviceModelState.Ready || known == OnDeviceModelState.Unsupported) return known
        val status = withModel { it.checkStatus() }
        val state =
            when (status) {
                FeatureStatus.AVAILABLE -> OnDeviceModelState.Ready
                FeatureStatus.UNAVAILABLE -> OnDeviceModelState.Unsupported
                FeatureStatus.DOWNLOADING -> known as? OnDeviceModelState.Downloading ?: OnDeviceModelState.Downloading(0, 0)
                FeatureStatus.DOWNLOADABLE ->
                    if (known == OnDeviceModelState.DownloadFailed) known else OnDeviceModelState.NeedsDownload
                else -> OnDeviceModelState.Unknown
            }
        if (_modelState.value !is OnDeviceModelState.Downloading || state == OnDeviceModelState.Ready) _modelState.value = state
        return state
    }

    fun downloadModel() {
        val activeScope = sessionScope ?: return
        if (_modelState.value is OnDeviceModelState.Downloading) return
        _modelState.value = OnDeviceModelState.Downloading(0, 0)
        activeScope.launch {
            val completed =
                withModel { activeModel ->
                    var total = 0L
                    activeModel.download().collect { status ->
                        when (status) {
                            is DownloadStatus.DownloadStarted -> {
                                total = status.bytesToDownload
                                _modelState.value = OnDeviceModelState.Downloading(0, total)
                            }
                            is DownloadStatus.DownloadProgress ->
                                _modelState.value = OnDeviceModelState.Downloading(status.totalBytesDownloaded, total)
                            is DownloadStatus.DownloadFailed -> throw status.e
                            else -> {}
                        }
                    }
                    true
                }
            _modelState.value = if (completed == true) OnDeviceModelState.Ready else OnDeviceModelState.DownloadFailed
        }
    }

    fun prefetch(callerScope: CoroutineScope) {
        callerScope.launch {
            if (isAvailable()) withModel { it.warmup() }
        }
    }

    suspend fun generateText(prompt: String): String? {
        if (Build.VERSION.SDK_INT < MIN_SDK_FOR_ML_KIT) return null
        return withModel { activeModel ->
            withTimeoutOrNull(INFERENCE_TIMEOUT_MS) {
                activeModel
                    .generateContent(prompt)
                    .candidates
                    .firstOrNull()
                    ?.text
            }
        }
    }

    @OptIn(ExperimentalGenAiApi::class)
    suspend fun supportsStructuredOutput(): Boolean =
        withModel { activeModel ->
            structuredOutput
                ?: activeModel.getAvailableFeatures().contains(Feature.STRUCTURED_OUTPUT).also { structuredOutput = it }
        } ?: false

    /** Null when the model gave no answer. */
    @OptIn(ExperimentalGenAiApi::class)
    suspend fun <T : Any> generateStructured(
        prompt: String,
        outputClass: KClass<T>,
    ): StructuredReply<T>? {
        if (Build.VERSION.SDK_INT < MIN_SDK_FOR_ML_KIT) return null
        return withModel { activeModel ->
            withTimeoutOrNull(INFERENCE_TIMEOUT_MS) {
                try {
                    activeModel
                        .generateContent(
                            generateTypedContentRequest(GenerateContentRequest.Builder(TextPart(prompt)).build(), outputClass),
                        ).candidates
                        .firstOrNull()
                        ?.response
                        ?.let { StructuredReply.Answer(it) }
                        ?: StructuredReply.Unreadable
                } catch (e: GenAiException) {
                    if (e.errorCode in UNREADABLE_STRUCTURED_OUTPUT) StructuredReply.Unreadable else throw e
                }
            }
        }
    }

    suspend fun suggest(
        description: String,
        categories: List<CategoryItem>,
    ): CategoryItem? =
        withModel { activeModel ->
            withTimeoutOrNull(INFERENCE_TIMEOUT_MS) {
                currentCoroutineContext().ensureActive()
                val response = activeModel.generateContent(buildCategoryPrompt(description, categories))
                currentCoroutineContext().ensureActive()
                parseCategoryResponse(
                    response.candidates
                        .firstOrNull()
                        ?.text
                        .orEmpty(),
                    categories,
                )
            }
        }
}
