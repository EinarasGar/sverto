import Foundation
import Observation
import SvertoCore

@Observable
final class AccountDeletionViewModel {
    private(set) var preview: AccountDeletionPreview?
    private(set) var loadError: String?
    private(set) var isDeleting = false

    let accountId: String
    private let store: AppStore

    init(store: AppStore, accountId: String) {
        self.store = store
        self.accountId = accountId
    }

    func load() async {
        loadError = nil
        do {
            preview = try await store.getAccountDeletionPreview(accountId: accountId)
        } catch {
            loadError = error.friendlyMessage
        }
    }

    func delete() async -> String? {
        isDeleting = true
        defer { isDeleting = false }
        do {
            try await store.deleteAccount(accountId: accountId)
            return nil
        } catch {
            return error.friendlyMessage
        }
    }
}
