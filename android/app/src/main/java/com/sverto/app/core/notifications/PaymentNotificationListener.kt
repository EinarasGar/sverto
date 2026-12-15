package com.sverto.app.core.notifications

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import com.sverto.app.SvertoApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

private const val TAG = "PaymentNotifications"

class PaymentNotificationListener : NotificationListenerService() {
    @OptIn(ExperimentalCoroutinesApi::class)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO.limitedParallelism(1))
    private val svertoApp get() = application as SvertoApp

    override fun onListenerConnected() {
        val shown =
            try {
                activeNotifications?.toList().orEmpty()
            } catch (e: SecurityException) {
                Log.w(TAG, "Active notifications unavailable", e)
                return
            }
        scope.launch {
            svertoApp.appStore.retainActiveNotificationKeys(shown.map { it.key })
            shown.forEach { svertoApp.paymentCapture.capture(it) }
        }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        scope.launch { svertoApp.paymentCapture.capture(sbn) }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) {
        scope.launch { svertoApp.appStore.notificationRemoved(sbn.key) }
    }

    override fun onListenerDisconnected() {
        requestRebind(svertoApp.paymentCapture.listenerComponent)
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }
}
