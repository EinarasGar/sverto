package com.sverto.app

internal data class MainStartupModules(
    val transactions: Boolean = false,
    val quickUploads: Boolean = false,
    val aiChat: Boolean = false,
)

internal data class SignedInStartupState(
    val userId: String,
    val onboarded: Boolean,
)

internal fun signedInStartupState(
    userId: String,
    onboardingVersion: Int,
    currentOnboardingVersion: Int,
): SignedInStartupState =
    SignedInStartupState(
        userId = userId,
        onboarded = onboardingVersion >= currentOnboardingVersion,
    )

internal fun mainStartupModules(
    currentRoute: String?,
    listPaneRoute: String?,
    hasSharedFiles: Boolean,
): MainStartupModules {
    val transactionRoute =
        currentRoute == "transactions" ||
            currentRoute?.startsWith("transactionDetail") == true ||
            currentRoute?.startsWith("createTransaction") == true ||
            currentRoute?.startsWith("editTransaction") == true ||
            currentRoute?.startsWith("groupAddTransaction") == true ||
            currentRoute?.startsWith("groupEditTransaction") == true
    val quickUploadRoute =
        currentRoute == "transactions" ||
            currentRoute == TO_REVIEW_ROUTE ||
            currentRoute?.startsWith("createTransaction") == true
    val transactionsListPane = listPaneRoute == "transactions"

    return MainStartupModules(
        transactions = transactionRoute || transactionsListPane || hasSharedFiles,
        quickUploads = quickUploadRoute || transactionsListPane || hasSharedFiles,
        aiChat = currentRoute == "ai_chat" || listPaneRoute == "ai_chat",
    )
}
