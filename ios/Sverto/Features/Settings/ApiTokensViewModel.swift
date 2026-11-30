import Foundation
import Observation
import SvertoCore

@Observable
final class ApiTokensViewModel {
    private(set) var tokens: [ApiToken] = []
    private(set) var isLoading = true
    private(set) var error: String?

    private let store: AppStore

    init(store: AppStore) {
        self.store = store
    }

    func load() async {
        error = nil
        do {
            tokens = try await store.listApiTokens()
        } catch {
            self.error = error.friendlyMessage
        }
        isLoading = false
    }

    func create(name: String) async throws -> String {
        let created = try await store.createApiToken(name: name)
        tokens.insert(created.token, at: 0)
        return created.secret
    }

    func revoke(_ token: ApiToken) async throws {
        try await store.deleteApiToken(tokenId: token.id)
        tokens.removeAll { $0.id == token.id }
    }
}

extension ApiToken {
    var createdLabel: String {
        DateText.parseServerTimestamp(createdAt)?.formatted(date: .abbreviated, time: .omitted) ?? createdAt
    }
}
