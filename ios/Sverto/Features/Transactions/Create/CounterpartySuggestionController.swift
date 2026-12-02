import Foundation
import Observation
import SvertoCore

@Observable
final class CounterpartySuggestionController {
    private(set) var names: [String] = []

    private let store: AppStore
    private var searchTask: Task<Void, Never>?

    init(store: AppStore) {
        self.store = store
    }

    func search(_ query: String) {
        searchTask?.cancel()
        let query = query.trimmingCharacters(in: .whitespacesAndNewlines)
        if !query.isEmpty {
            names = names.filter { $0.localizedCaseInsensitiveContains(query) }
        }
        searchTask = Task { [store] in
            if !query.isEmpty {
                try? await Task.sleep(for: .milliseconds(250))
            }
            guard !Task.isCancelled else { return }
            let found = (try? await store.searchCounterparties(query: query)) ?? []
            guard !Task.isCancelled else { return }
            names = found
        }
    }

    func clear() {
        searchTask?.cancel()
        searchTask = nil
        names = []
    }
}
