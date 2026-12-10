import SwiftUI

struct ToReviewScreen: View {
    @Environment(QuickUploadViewModel.self) private var quickUploads
    @Environment(HeldTransactionsViewModel.self) private var held
    @Environment(ShellState.self) private var shell

    private var items: [ReviewItem] { ReviewItem.list(uploads: quickUploads.items, held: held.items) }

    var body: some View {
        List {
            ReviewSection(items: items)
        }
        .listStyle(.insetGrouped)
        .navigationTitle("To review")
        .modifier(ReviewPresentations())
        .refreshable {
            async let uploads: Void = quickUploads.refresh()
            async let heldRows: Void = held.load()
            _ = await (uploads, heldRows)
        }
        .onChange(of: items.isEmpty) { _, empty in
            if empty { shell.pop() }
        }
    }
}
