import SvertoCore
import SwiftUI

struct TransactionsModelsHost<Content: View>: View {
    @State private var transactions: TransactionsViewModel
    @State private var quickUploads: QuickUploadViewModel
    @State private var held: HeldTransactionsViewModel
    private let content: Content

    init(store: AppStore, @ViewBuilder content: () -> Content) {
        _transactions = State(initialValue: TransactionsViewModel(store: store))
        _quickUploads = State(initialValue: QuickUploadViewModel(store: store))
        _held = State(initialValue: HeldTransactionsViewModel(store: store))
        self.content = content()
    }

    var body: some View {
        content
            .environment(transactions)
            .environment(quickUploads)
            .environment(held)
            .onAppear { quickUploads.start() }
            .onDisappear { quickUploads.stop() }
    }
}
