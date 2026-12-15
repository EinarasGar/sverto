package com.sverto.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.sverto.app.core.notifications.PaymentCapture
import uniffi.sverto_core.NotificationReadingMode

/**
 * `adb shell am broadcast -n <package>/com.sverto.app.PaymentCaptureDebugReceiver --es app com.android.shell`
 * turns capture on and watches the app (`--es name Revolut` shows it under that name). `--es mode on_device|server` picks the reading mode,
 * and `--ez enabled false` turns capture off.
 */
class PaymentCaptureDebugReceiver : BroadcastReceiver() {
    override fun onReceive(
        context: Context,
        intent: Intent,
    ) {
        val capture = PaymentCapture.from(context)
        intent.getStringExtra("app")?.let { app ->
            val name = intent.getStringExtra("name")
            // Watching keeps an existing app's name, so a new name needs the app re-added.
            if (name != null) capture.unwatchApp(app)
            capture.watchApp(app, name ?: app.substringAfterLast('.').replaceFirstChar(Char::uppercase))
        }
        intent.getStringExtra("mode")?.let {
            capture.setReadingMode(if (it == "on_device") NotificationReadingMode.ON_DEVICE else NotificationReadingMode.SERVER)
        }
        if (intent.hasExtra("app") || intent.hasExtra("enabled")) {
            capture.setEnabled(intent.getBooleanExtra("enabled", true))
        }
    }
}
