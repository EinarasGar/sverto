import Foundation
import Observation
import SvertoCore

@Observable
final class AccountsSettingsViewModel {
    private(set) var accounts: [AccountListItem] = []
    private(set) var isLoading = true
    private(set) var loadError: String?
    private(set) var updatingIds: Set<String> = []

    private let store: AppStore

    init(store: AppStore) {
        self.store = store
    }

    func load() async {
        loadError = nil
        do {
            accounts = try await store.listSvertoAccounts()
        } catch {
            loadError = error.friendlyMessage
        }
        isLoading = false
    }

    func toggleHidden(_ account: AccountListItem) async -> String? {
        let hidden = !account.hidden
        updatingIds.insert(account.id)
        defer { updatingIds.remove(account.id) }
        do {
            try await store.setAccountHidden(accountId: account.id, hidden: hidden)
            if let index = accounts.firstIndex(where: { $0.id == account.id }) {
                accounts[index].hidden = hidden
            }
            return nil
        } catch {
            return error.friendlyMessage
        }
    }
}
