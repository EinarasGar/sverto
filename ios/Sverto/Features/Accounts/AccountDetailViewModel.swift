import Foundation
import Observation
import SvertoCore

@Observable
final class AccountDetailViewModel {
    // The core has one account-detail observer. Swapping the account in the detail column can show the old
    // screen again after the new one registered, so a screen coming back only takes the observer when it is free.
    private static weak var observing: AccountDetailViewModel?

    private(set) var state: AccountDetailState
    private(set) var isRefreshing = false
    private(set) var syncState = AccountSyncState()
    private(set) var isHidden: Bool?

    let accountId: String
    private let accountName: String
    private let accountTypeId: Int32
    private let store: AppStore
    private var bridge: AccountDetailObserverBridge?
    private var hasLoaded = false

    init(store: AppStore, accountId: String, accountName: String, accountTypeId: Int32) {
        self.store = store
        self.accountId = accountId
        self.accountName = accountName
        self.accountTypeId = accountTypeId
        state = AccountDetailState(
            isLoading: true,
            error: nil,
            accountId: accountId,
            accountName: accountName,
            accountTypeId: accountTypeId,
            chartData: [],
            holdings: [],
            balances: [],
            cashBalance: 0,
            totalValue: 0,
            totalCostBasis: 0,
            unrealizedGains: 0,
            realizedGains: 0,
            totalFees: 0,
            recentTransactions: [],
            baseTicker: ""
        )
    }

    var isInvestmentAccount: Bool { AccountTypeVisuals.isInvestment(accountTypeId) }
    var showsBalances: Bool { state.balances.count > (isInvestmentAccount ? 0 : 1) }
    var showsLoading: Bool { state.isLoading && !isRefreshing }

    func start() async {
        observeIfNeeded()
        guard !hasLoaded else { return }
        hasLoaded = true
        async let detail: Void = store.loadAccountDetail(
            accountId: accountId,
            accountName: accountName,
            accountTypeId: accountTypeId
        )
        async let sync: Void = loadSyncInfo()
        async let hidden: Void = loadHidden()
        _ = await (detail, sync, hidden)
    }

    func stop() {
        guard bridge != nil else { return }
        bridge = nil
        guard Self.observing === self else { return }
        Self.observing = nil
        store.unobserveAccountDetail()
    }

    func refresh() async {
        isRefreshing = true
        await store.refreshAccountDetail()
        isRefreshing = false
    }

    func setHidden(_ hidden: Bool) async -> String? {
        do {
            try await store.setAccountHidden(accountId: accountId, hidden: hidden)
            isHidden = hidden
            return nil
        } catch {
            return error.friendlyMessage
        }
    }

    private func loadHidden() async {
        isHidden = try? await store.getAccount(accountId: accountId).hidden
    }

    func loadSyncInfo() async {
        do {
            let connections = try await store.listConnectorConnections()
            let bindings = try await store.listConnectorBindings()
            let credentialModes = Dictionary(
                connections.map { ($0.id, $0.credentialMode) },
                uniquingKeysWith: { _, latest in latest }
            )
            let targets = bindings
                .filter { $0.svertoAccountId == accountId }
                .compactMap { binding in
                    credentialModes[binding.connectionId].map { AccountSyncTarget(binding: binding, credentialMode: $0) }
                }
            syncState.targets = targets
            syncState.lastSyncAt = targets.compactMap(\.binding.lastSyncAt).max()
        } catch {}
    }

    func sync() async {
        syncState.isSyncing = true
        syncState.message = nil
        var queued = 0
        var imported: Int64 = 0
        var failure: String?
        for target in syncState.targets where target.isActive {
            do {
                let outcome = try await store.syncConnectorBinding(
                    bindingId: target.binding.id,
                    connectionId: target.binding.connectionId,
                    credentialMode: target.credentialMode
                )
                if outcome.status == "queued" {
                    queued += 1
                } else {
                    imported += outcome.report?.newTransactions ?? 0
                }
            } catch ApiError.MissingLocalCredential {
                syncState.isSyncing = false
                syncState.promptConnectionId = target.binding.connectionId
                return
            } catch {
                failure = error.friendlyMessage
            }
        }
        syncState.isSyncing = false
        syncState.message = failure ?? Self.syncSummary(queued: queued, imported: imported)
        await refresh()
        await loadSyncInfo()
    }

    func saveTransientKey(connectionId: String, key: String) async {
        let store = self.store
        await Task.detached { store.saveConnectorCredential(connectionId: connectionId, secret: key) }.value
        syncState.promptConnectionId = nil
        await sync()
    }

    func dismissKeyPrompt() {
        syncState.promptConnectionId = nil
    }

    func consumeSyncMessage() {
        syncState.message = nil
    }

    private static func syncSummary(queued: Int, imported: Int64) -> String {
        if queued > 0, imported == 0 {
            return "Sync started"
        }
        if imported > 0 {
            return "\(imported) new transactions"
        }
        return "Up to date"
    }

    private func observeIfNeeded() {
        guard bridge == nil, !hasLoaded || Self.observing == nil else { return }
        let bridge = AccountDetailObserverBridge { [weak self, accountId] state in
            guard state.accountId == accountId else { return }
            Task { @MainActor [weak self] in self?.state = state }
        }
        self.bridge = bridge
        Self.observing = self
        store.observeAccountDetail(observer: bridge)
    }
}
