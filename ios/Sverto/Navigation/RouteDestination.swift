import SvertoCore
import SwiftUI

struct RouteDestination: View {
    let route: AppRoute
    @Environment(\.detailColumnRoot) private var detailColumnRoot

    var body: some View {
        // showFromRoot swaps the route at the same path index, and SwiftUI would keep the old screen's state there.
        screen
            .id(route)
            .offlineBannerInset()
            .maxContentWidth(route.takesFocus ? Layout.readableWidth : Layout.contentWidth)
            .navigationBarBackButtonHidden(hidesBackButton)
    }

    // A value set here overrides one set inside the screen, so forms hide their back button here too.
    private var hidesBackButton: Bool {
        if route == detailColumnRoot { return true }
        switch route {
        case .createTransaction, .editTransaction, .createTransactionGroup, .editTransactionGroup,
             .groupAddTransaction, .groupEditTransaction, .addAccount, .editAccount, .addProperty:
            return true
        default:
            return false
        }
    }

    @ViewBuilder
    private var screen: some View {
        switch route {
        case let .transactionDetail(id):
            TransactionDetailScreen(transactionId: id)
        case let .createTransaction(typeKey, quickUploadId):
            CreateTransactionScreen(typeKey: typeKey, quickUploadId: quickUploadId)
        case let .editTransaction(typeKey, txId):
            CreateTransactionScreen(typeKey: typeKey, quickUploadId: nil, editTransactionId: txId)
        case let .createTransactionGroup(quickUploadId, fromSelection):
            CreateTransactionGroupScreen(quickUploadId: quickUploadId, fromSelection: fromSelection)
        case .toReview:
            ToReviewScreen()
        case let .editTransactionGroup(groupId):
            CreateTransactionGroupScreen(quickUploadId: nil, fromSelection: false, editGroupId: groupId)
        case let .groupAddTransaction(typeKey):
            CreateTransactionScreen(typeKey: typeKey, quickUploadId: nil, groupChildMode: .add)
        case let .groupEditTransaction(typeKey, index):
            CreateTransactionScreen(typeKey: typeKey, quickUploadId: nil, groupChildMode: .edit(index: index))
        case let .accountDetail(accountId, accountName, accountTypeId):
            AccountDetailScreen(accountId: accountId, accountName: accountName, accountTypeId: accountTypeId)
        case let .accountDeletion(accountId, accountName):
            AccountDeletionScreen(accountId: accountId, accountName: accountName)
        case .accountsSettings:
            AccountsSettingsScreen()
        case let .accountAssetDetail(accountId, accountName, assetId):
            AccountAssetDetailScreen(accountId: accountId, accountName: accountName, assetId: assetId)
        case let .accountTransactions(accountId):
            ScopedTransactionsScreen(scope: .account(accountId: accountId), title: "Transactions")
        case let .assetTransactions(assetId, accountId, title, subtitle):
            ScopedTransactionsScreen(scope: .asset(assetId: assetId, accountId: accountId), title: title, subtitle: subtitle)
        case .addAccount:
            AddAccountScreen(accountId: nil)
        case let .editAccount(accountId):
            AddAccountScreen(accountId: accountId)
        case let .propertyDetail(propertyId, name):
            PropertyDetailScreen(propertyId: propertyId, name: name)
        case .addProperty:
            AddPropertyScreen()
        case let .propertyValuations(assetId, currencyAssetId, currencyTicker):
            PropertyValuationsScreen(assetId: assetId, currencyAssetId: currencyAssetId, currencyTicker: currencyTicker)
        case let .assetOverview(assetId, userAsset):
            AssetOverviewScreen(assetId: assetId, userAsset: userAsset)
        case let .currencyDetail(assetId, name, accountId):
            CurrencyDetailScreen(assetId: assetId, name: name, accountId: accountId)
        case let .currencyTransactions(assetId, title):
            ScopedTransactionsScreen(scope: .currency(assetId: assetId), title: title)
        case .customAssets:
            CustomAssetsScreen()
        case .customCategories:
            CustomCategoriesScreen()
        case .connectors:
            ConnectorsScreen()
        case .apiTokens:
            ApiTokensScreen()
        case let .connectorDetail(providerKind):
            ConnectorDetailScreen(providerKind: providerKind)
        case let .connectionDetail(connectionId):
            ConnectionDetailScreen(connectionId: connectionId)
        case let .bindingSetup(connectionId):
            BindingSetupScreen(connectionId: connectionId)
        case let .providerAccountDetail(connectionId, providerAccountId, displayName, currency, fromLinkSetup):
            ProviderAccountDetailScreen(
                connectionId: connectionId,
                providerAccountId: providerAccountId,
                displayName: displayName,
                currency: currency,
                fromLinkSetup: fromLinkSetup
            )
        case let .connectTrueLayer(code, state, error):
            ConnectTrueLayerScreen(oauthCode: code, oauthState: state, oauthError: error)
        case let .connectEnableBanking(code, state, error):
            ConnectEnableBankingScreen(oauthCode: code, oauthState: state, oauthError: error)
        case .connectTrading212:
            ConnectTrading212Screen()
        case .imports:
            ImportsScreen()
        case let .importSession(id, pickFiles):
            ImportSessionScreen(sessionId: id, pickFilesOnOpen: pickFiles)
        case let .importItems(sessionId):
            ImportItemsScreen(sessionId: sessionId)
        }
    }
}
