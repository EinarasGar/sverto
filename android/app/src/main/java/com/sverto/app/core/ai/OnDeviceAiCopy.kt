package com.sverto.app.core.ai

object OnDeviceAiCopy {
    const val TITLE = "On-device AI"
    const val SETTING_DESCRIPTION =
        "Suggests categories using Google's ML Kit on this device. " +
            "Your transaction details stay on this device; Google receives usage data."

    const val ENABLE = "Turn on"
    const val DECLINE = "Not now"

    const val INPUTS =
        "Google ML Kit uses your transaction descriptions and category names on this device to suggest categories, " +
            "and, if you choose it, your payment notifications to read payments. " +
            "ML Kit does not send those inputs or its suggestions to Google."
    const val TELEMETRY =
        "Google receives device and app information, identifiers, and ML Kit usage and performance data. " +
            "Google uses this data to operate, maintain and improve its APIs and detect abuse. " +
            "Using it may need a one-time download of Google's AI model, which you start yourself."
    const val OPTIONAL =
        "This is optional. You can turn it off any time in Settings. " +
            "Turning it off stops new suggestions; it does not delete data Google already received " +
            "or stop delivery of metrics already queued."

    const val MODEL_NEEDED = "Download Gemini Nano"
    const val MODEL_NEEDED_DETAIL = "On-device AI needs Google's AI model on this phone. It's a one-time download."
    const val MODEL_DOWNLOADING = "Downloading Gemini Nano"
    const val MODEL_FAILED = "Download didn't finish"
    const val MODEL_FAILED_DETAIL = "Check your connection and try again."
    const val MODEL_UNSUPPORTED = "This phone can't run on-device AI"
    const val DOWNLOAD = "Download"
    const val RETRY = "Try again"

    const val PRIVACY = "Google ML Kit privacy"
    const val PRIVACY_URL = "https://developers.google.com/ml-kit/terms"
}
