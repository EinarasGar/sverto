package com.sverto.app.core.ai

sealed interface OnDeviceModelState {
    data object Unknown : OnDeviceModelState

    data object Unsupported : OnDeviceModelState

    data object NeedsDownload : OnDeviceModelState

    data class Downloading(
        val downloadedBytes: Long,
        val totalBytes: Long,
    ) : OnDeviceModelState

    data object DownloadFailed : OnDeviceModelState

    data object Ready : OnDeviceModelState
}
