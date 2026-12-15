package com.sverto.app.core.notifications

import android.content.Context
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.clerk.api.Clerk
import com.sverto.app.SvertoApp
import com.sverto.app.feature.server.ServerPreferences
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withTimeoutOrNull
import uniffi.sverto_core.AuthMode
import uniffi.sverto_core.NotificationUploadResult
import java.util.concurrent.TimeUnit

private const val UPLOAD_WORK = "payment-notification-upload"
private const val BACKOFF_SECONDS = 30L
private const val CLERK_START_TIMEOUT_MS = 15_000L

class NotificationUploadWorker(
    context: Context,
    params: WorkerParameters,
) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val app = applicationContext as SvertoApp
        // Without a session the captures wait for the next app open, which flushes them again.
        if (!signedIn(app)) return Result.success()
        val result = app.appStore.uploadNotificationCaptures()
        app.paymentCapture.onUploadFinished(result)
        return if (result == NotificationUploadResult.RetryLater) Result.retry() else Result.success()
    }

    /**
     * The system may start the process just for the listener or this worker, with no activity to
     * pick the server and restore the session. While the app is open the activity owns that.
     */
    private suspend fun signedIn(app: SvertoApp): Boolean {
        val store = app.appStore
        if (store.hasUser()) return true
        val foreground =
            ProcessLifecycleOwner
                .get()
                .lifecycle.currentState
                .isAtLeast(Lifecycle.State.STARTED)
        if (foreground) return false
        val server = ServerPreferences(app).activeServerFlow.first() ?: return false
        store.resumeServer(server.url, server.authMode)
        if (!store.hasSession()) return false
        if (server.authMode == AuthMode.CLERK) {
            app.ensureClerkInitialised()
            withTimeoutOrNull(CLERK_START_TIMEOUT_MS) { Clerk.isInitialized.first { it } } ?: return false
            if (Clerk.user == null) return false
        }
        if (store.restoreCachedMe() == null) store.onSignIn()
        return store.hasUser()
    }

    companion object {
        fun enqueue(context: Context) {
            val request =
                OneTimeWorkRequestBuilder<NotificationUploadWorker>()
                    .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, BACKOFF_SECONDS, TimeUnit.SECONDS)
                    .build()
            WorkManager
                .getInstance(context)
                .enqueueUniqueWork(UPLOAD_WORK, ExistingWorkPolicy.KEEP, request)
        }
    }
}
