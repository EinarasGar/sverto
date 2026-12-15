package com.sverto.app.core

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewmodel.CreationExtras
import com.sverto.app.SvertoApp
import com.sverto.app.feature.accounts.AccountDetailViewModel
import com.sverto.app.feature.accounts.AccountsViewModel
import com.sverto.app.feature.accounts.AddAccountViewModel
import com.sverto.app.feature.accounts.AssetDetailViewModel
import com.sverto.app.feature.accounts.DeleteAccountViewModel
import com.sverto.app.feature.aichat.AiChatViewModel
import com.sverto.app.feature.assets.AssetOverviewViewModel
import com.sverto.app.feature.assets.CustomAssetsViewModel
import com.sverto.app.feature.assets.MarketsListViewModel
import com.sverto.app.feature.categories.CustomCategoriesViewModel
import com.sverto.app.feature.connectors.BindingSetupViewModel
import com.sverto.app.feature.connectors.ConnectEnableBankingViewModel
import com.sverto.app.feature.connectors.ConnectTrading212ViewModel
import com.sverto.app.feature.connectors.ConnectTrueLayerViewModel
import com.sverto.app.feature.connectors.ConnectionDetailViewModel
import com.sverto.app.feature.connectors.ConnectorsViewModel
import com.sverto.app.feature.connectors.PaymentNotificationsViewModel
import com.sverto.app.feature.connectors.ProviderAccountDetailViewModel
import com.sverto.app.feature.imports.ImportItemsViewModel
import com.sverto.app.feature.imports.ImportSessionViewModel
import com.sverto.app.feature.imports.ImportsViewModel
import com.sverto.app.feature.onboarding.OnboardingViewModel
import com.sverto.app.feature.portfolio.CurrencyDetailViewModel
import com.sverto.app.feature.portfolio.HomeViewModel
import com.sverto.app.feature.properties.AddPropertyViewModel
import com.sverto.app.feature.properties.PropertyDetailViewModel
import com.sverto.app.feature.properties.PropertyValuationsViewModel
import com.sverto.app.feature.settings.AccountsSettingsViewModel
import com.sverto.app.feature.settings.AiUsageViewModel
import com.sverto.app.feature.settings.ApiTokensViewModel
import com.sverto.app.feature.settings.ExportsViewModel
import com.sverto.app.feature.transactions.ScopedTransactionsViewModel
import com.sverto.app.feature.transactions.TransactionSearchViewModel
import com.sverto.app.feature.transactions.TransactionsViewModel
import com.sverto.app.feature.transactions.create.CreateTransactionViewModel
import com.sverto.app.feature.transactions.group.CreateTransactionGroupViewModel
import com.sverto.app.feature.transactions.held.HeldTransactionsViewModel
import com.sverto.app.feature.transactions.quickupload.QuickUploadViewModel
import com.sverto.app.feature.assets.AssetDetailViewModel as MarketAssetDetailViewModel

object SvertoViewModelFactory : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST", "CyclomaticComplexMethod")
    override fun <T : ViewModel> create(
        modelClass: Class<T>,
        extras: CreationExtras,
    ): T {
        val app = extras[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY] as SvertoApp
        val appStore = app.appStore
        return when {
            modelClass.isAssignableFrom(HomeViewModel::class.java) ->
                HomeViewModel(appStore) as T
            modelClass.isAssignableFrom(TransactionsViewModel::class.java) ->
                TransactionsViewModel(appStore) as T
            modelClass.isAssignableFrom(TransactionSearchViewModel::class.java) ->
                TransactionSearchViewModel(appStore) as T
            modelClass.isAssignableFrom(CreateTransactionViewModel::class.java) ->
                CreateTransactionViewModel(appStore, app.categorySuggester) as T
            modelClass.isAssignableFrom(CreateTransactionGroupViewModel::class.java) ->
                CreateTransactionGroupViewModel(appStore, app.categorySuggester) as T
            modelClass.isAssignableFrom(QuickUploadViewModel::class.java) ->
                QuickUploadViewModel(appStore) as T
            modelClass.isAssignableFrom(HeldTransactionsViewModel::class.java) ->
                HeldTransactionsViewModel(appStore) as T
            modelClass.isAssignableFrom(AccountsViewModel::class.java) ->
                AccountsViewModel(appStore) as T
            modelClass.isAssignableFrom(AccountDetailViewModel::class.java) ->
                AccountDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(DeleteAccountViewModel::class.java) ->
                DeleteAccountViewModel(appStore) as T
            modelClass.isAssignableFrom(AccountsSettingsViewModel::class.java) ->
                AccountsSettingsViewModel(appStore) as T
            modelClass.isAssignableFrom(ScopedTransactionsViewModel::class.java) ->
                ScopedTransactionsViewModel(appStore) as T
            modelClass.isAssignableFrom(AssetDetailViewModel::class.java) ->
                AssetDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(CustomCategoriesViewModel::class.java) ->
                CustomCategoriesViewModel(appStore) as T
            modelClass.isAssignableFrom(AiChatViewModel::class.java) ->
                AiChatViewModel(appStore) as T
            modelClass.isAssignableFrom(AddAccountViewModel::class.java) ->
                AddAccountViewModel(appStore) as T
            modelClass.isAssignableFrom(CurrencyDetailViewModel::class.java) ->
                CurrencyDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(PropertyDetailViewModel::class.java) ->
                PropertyDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(AddPropertyViewModel::class.java) ->
                AddPropertyViewModel(appStore) as T
            modelClass.isAssignableFrom(PropertyValuationsViewModel::class.java) ->
                PropertyValuationsViewModel(appStore) as T
            modelClass.isAssignableFrom(MarketsListViewModel::class.java) ->
                MarketsListViewModel(appStore) as T
            modelClass.isAssignableFrom(MarketAssetDetailViewModel::class.java) ->
                MarketAssetDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(CustomAssetsViewModel::class.java) ->
                CustomAssetsViewModel(appStore) as T
            modelClass.isAssignableFrom(OnboardingViewModel::class.java) ->
                OnboardingViewModel(appStore) as T
            modelClass.isAssignableFrom(AiUsageViewModel::class.java) ->
                AiUsageViewModel(appStore) as T
            modelClass.isAssignableFrom(ExportsViewModel::class.java) ->
                ExportsViewModel(appStore) as T
            modelClass.isAssignableFrom(ApiTokensViewModel::class.java) ->
                ApiTokensViewModel(appStore) as T
            modelClass.isAssignableFrom(AssetOverviewViewModel::class.java) ->
                AssetOverviewViewModel(appStore) as T
            modelClass.isAssignableFrom(ConnectorsViewModel::class.java) ->
                ConnectorsViewModel(appStore) as T
            modelClass.isAssignableFrom(PaymentNotificationsViewModel::class.java) ->
                PaymentNotificationsViewModel(appStore, app.paymentCapture, app.categorySuggester) as T
            modelClass.isAssignableFrom(ConnectionDetailViewModel::class.java) ->
                ConnectionDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(BindingSetupViewModel::class.java) ->
                BindingSetupViewModel(appStore) as T
            modelClass.isAssignableFrom(ProviderAccountDetailViewModel::class.java) ->
                ProviderAccountDetailViewModel(appStore) as T
            modelClass.isAssignableFrom(ConnectTrueLayerViewModel::class.java) ->
                ConnectTrueLayerViewModel(appStore) as T
            modelClass.isAssignableFrom(ConnectEnableBankingViewModel::class.java) ->
                ConnectEnableBankingViewModel(appStore) as T
            modelClass.isAssignableFrom(ConnectTrading212ViewModel::class.java) ->
                ConnectTrading212ViewModel(appStore) as T
            modelClass.isAssignableFrom(ImportsViewModel::class.java) ->
                ImportsViewModel(appStore) as T
            modelClass.isAssignableFrom(ImportSessionViewModel::class.java) ->
                ImportSessionViewModel(appStore) as T
            modelClass.isAssignableFrom(ImportItemsViewModel::class.java) ->
                ImportItemsViewModel(appStore) as T
            else -> throw IllegalArgumentException("Unknown ViewModel: ${modelClass.name}")
        }
    }
}
