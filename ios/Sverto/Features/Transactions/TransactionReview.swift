import SvertoCore

extension TransactionListItem {
    var reviewIds: [String] {
        isGroup ? children.map(\.id) : [id]
    }

    var needsReview: Bool {
        isGroup ? children.contains { $0.visibility == .ghost } : visibility == .ghost
    }

    func reviewed(_ ids: [String]) -> TransactionListItem {
        var copy = self
        if ids.contains(id) { copy.visibility = .default }
        copy.children = children.map { $0.reviewed(ids) }
        return copy
    }
}
