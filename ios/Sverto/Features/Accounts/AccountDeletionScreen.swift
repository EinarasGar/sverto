import SvertoCore
import SwiftUI

struct AccountDeletionScreen: View {
    let accountId: String
    let accountName: String

    @Environment(AppServices.self) private var services

    var body: some View {
        AccountDeletionContent(store: services.store, accountId: accountId, accountName: accountName)
    }
}

private struct AccountDeletionContent: View {
    @State private var model: AccountDeletionViewModel
    @Environment(ShellState.self) private var shell
    @Environment(ToastCenter.self) private var toasts

    private let accountName: String

    init(store: AppStore, accountId: String, accountName: String) {
        self.accountName = accountName
        _model = State(initialValue: AccountDeletionViewModel(store: store, accountId: accountId))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Delete \(accountName)?")
                        .font(.title2.bold())
                        .accessibilityAddTraits(.isHeader)
                    Text("This can't be undone.")
                        .foregroundStyle(.secondary)
                }
                consequences
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, Layout.cardPadding)
            .padding(.vertical, 8)
        }
        .groupedScreenBackground()
        .navigationBarTitleDisplayMode(.inline)
        .safeAreaInset(edge: .bottom) {
            deleteButton
        }
        .task { await model.load() }
    }

    @ViewBuilder
    private var consequences: some View {
        if let preview = model.preview {
            let lines = consequenceLines(preview)
            if !lines.isEmpty {
                GroupedCard {
                    VStack(spacing: 0) {
                        ForEach(Array(lines.enumerated()), id: \.offset) { index, line in
                            ConsequenceRow(systemImage: line.systemImage, text: line.text)
                            if index < lines.count - 1 {
                                RowDivider(leadingInset: Layout.cardPadding + 28 + Layout.rowSpacing)
                            }
                        }
                    }
                }
            }
        } else if let error = model.loadError {
            ContentUnavailableView {
                Label("Couldn't check what this deletes", systemImage: "exclamationmark.triangle")
            } description: {
                Text(error)
            } actions: {
                Button("Retry") {
                    Task { await model.load() }
                }
                .buttonStyle(.borderedProminent)
            }
        } else {
            ProgressView()
                .frame(maxWidth: .infinity, minHeight: 120)
                .accessibilityLabel("Checking what this deletes")
        }
    }

    private var deleteButton: some View {
        Button(role: .destructive) {
            Task { await delete() }
        } label: {
            Group {
                if model.isDeleting {
                    ProgressView()
                        .tint(.white)
                } else {
                    Text("Delete account")
                        .fontWeight(.semibold)
                        .foregroundStyle(.white)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 28)
        }
        .buttonStyle(.glassProminent)
        .tint(.red)
        .controlSize(.large)
        .accessibilityLabel("Delete account")
        .accessibilityValue(model.isDeleting ? "In progress" : "")
        .disabled(model.preview == nil || model.isDeleting)
        .padding(.horizontal, 24)
        .padding(.vertical, 12)
    }

    private func consequenceLines(_ preview: AccountDeletionPreview) -> [(systemImage: String, text: String)] {
        var lines: [(systemImage: String, text: String)] = []
        if preview.erasedTransactions > 0 {
            let count = preview.erasedTransactions
            lines.append((
                "trash",
                "\(count) \(count == 1 ? "transaction" : "transactions") recorded only in this account will be erased."
            ))
        }
        if preview.replacedTransactions > 0 {
            let count = preview.replacedTransactions
            lines.append((
                "arrow.left.arrow.right",
                "\(count) \(count == 1 ? "transaction" : "transactions") shared with other accounts will be replaced: transfers with this account become transfers from or to “\(accountName)”, and the other account keeps its money."
            ))
        }
        if preview.repricedTransfers > 0 {
            let count = preview.repricedTransfers
            lines.append((
                "chart.line.uptrend.xyaxis",
                "\(count) asset \(count == 1 ? "move" : "moves") will be priced at market value on their transfer date, which changes gains in the receiving account."
            ))
        }
        if preview.deletesProperty {
            lines.append((
                "house",
                "The property and its value history are deleted too; linked loans stay as accounts."
            ))
        }
        return lines
    }

    private func delete() async {
        if let error = await model.delete() {
            toasts.showError(error)
            return
        }
        shell.closeScreens(ofDeletedAccount: model.accountId, named: accountName)
        toasts.show("\(accountName) deleted")
    }
}

private struct ConsequenceRow: View {
    let systemImage: String
    let text: String

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: Layout.rowSpacing) {
            Image(systemName: systemImage)
                .foregroundStyle(.secondary)
                .frame(width: 28)
                .accessibilityHidden(true)
            Text(text)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(Layout.cardPadding)
    }
}
