import Foundation
import Observation
import SvertoCore

@Observable
final class HomeViewModel {
    private(set) var state = PortfolioState(
        isLoading: true,
        error: nil,
        holdings: [],
        liabilities: [],
        holdingsTotal: 0,
        liabilitiesTotal: 0,
        chartData: [],
        baseTicker: "",
        chartUnavailable: false,
        filterGroups: [],
        hiddenCount: 0,
        hasSavedFilter: false
    )

    private let store: AppStore
    private var bridge: PortfolioObserverBridge?
    private var hasLoaded = false

    init(store: AppStore) {
        self.store = store
    }

    func start() async {
        observeIfNeeded()
        guard !hasLoaded else { return }
        hasLoaded = true
        await store.loadPortfolio()
    }

    func load() async {
        await store.loadPortfolio()
    }

    func refresh() async {
        await store.refreshPortfolio()
    }

    func setHidden(_ accountIds: [String], hidden: Bool) {
        Task { await store.setPortfolioAccountsHidden(accountIds: accountIds, hidden: hidden) }
    }

    func resetFilter() {
        Task { await store.resetPortfolioFilter() }
    }

    func stop() {
        guard bridge != nil else { return }
        bridge = nil
        store.unobservePortfolio()
    }

    private func observeIfNeeded() {
        guard bridge == nil else { return }
        let bridge = PortfolioObserverBridge { [weak self] state in
            Task { @MainActor [weak self] in self?.state = state }
        }
        self.bridge = bridge
        store.observePortfolio(observer: bridge)
    }
}
