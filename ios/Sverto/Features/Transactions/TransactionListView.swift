import SwiftUI
import SvertoCore

struct TransactionListView: View {
    let model: TransactionsViewModel
    let quickUploads: QuickUploadViewModel
    let held: HeldTransactionsViewModel
    let highlightedId: String?
    let onTransactionTap: (TransactionListItem) -> Void

    private static let loadMoreBuffer = 3
    private static let reviewRows = 3

    private var loadMoreTriggerIds: Set<String> {
        Set(model.state.items.suffix(Self.loadMoreBuffer).map(\.id))
    }

    var body: some View {
        ScrollViewReader { proxy in
            List {
                if !reviewItems.isEmpty {
                    ReviewSection(items: reviewItems, limit: Self.reviewRows)
                }
                if model.state.items.isEmpty, reviewItems.isEmpty {
                    emptySection
                } else {
                    TransactionDaySections(
                        groups: TransactionDayGrouping.group(model.state.items),
                        selectedIds: model.selectedIds,
                        highlightedId: highlightedId,
                        onTap: onTransactionTap,
                        onToggleSelect: model.toggleSelection,
                        onRowAppear: loadMoreIfNearEnd
                    )
                }
                if model.state.isLoadingMore {
                    loadingMoreSection
                }
            }
            .listStyle(.insetGrouped)
            .modifier(ReviewPresentations())
            .keepsRootScrollOffset()
            .refreshable {
                async let transactions: Void = model.refresh()
                async let uploads: Void = quickUploads.refresh()
                async let heldRows: Void = held.load()
                _ = await (transactions, uploads, heldRows)
            }
            .onChange(of: reviewItems.count) { oldCount, newCount in
                guard newCount > oldCount else { return }
                withAnimation { proxy.scrollTo(ReviewSection.anchor, anchor: .top) }
            }
        }
    }

    private var reviewItems: [ReviewItem] {
        ReviewItem.list(uploads: quickUploads.items, held: held.items)
    }

    private var emptySection: some View {
        Section {
            ContentUnavailableView("No transactions yet", systemImage: "list.bullet.rectangle.portrait")
                .frame(maxWidth: .infinity)
                .padding(.vertical, 40)
                .listRowBackground(Color.clear)
                .listRowSeparator(.hidden)
        }
    }

    private var loadingMoreSection: some View {
        Section {
            ProgressView()
                .frame(maxWidth: .infinity)
                .listRowBackground(Color.clear)
                .listRowSeparator(.hidden)
                .accessibilityLabel("Loading more transactions")
        }
    }

    private func loadMoreIfNearEnd(_ transaction: TransactionListItem) {
        guard loadMoreTriggerIds.contains(transaction.id) else { return }
        Task { await model.loadMore() }
    }
}
