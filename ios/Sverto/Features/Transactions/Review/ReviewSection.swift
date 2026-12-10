import SvertoCore
import SwiftUI

enum ReviewItem: Identifiable {
    case upload(QuickUploadUiItem)
    case held(HeldTransaction)

    var id: String {
        switch self {
        case let .upload(item): "upload_\(item.id)"
        case let .held(held): "held_\(held.id)"
        }
    }

    static func list(uploads: [QuickUploadUiItem], held: [HeldTransaction]) -> [ReviewItem] {
        uploads.map(ReviewItem.upload) + held.map(ReviewItem.held)
    }
}

extension EnvironmentValues {
    @Entry var openReviewItem: (ReviewItem) -> Void = { _ in }
}

struct ReviewSection: View {
    static let anchor = "to_review"
    let items: [ReviewItem]
    var limit: Int? = nil

    @Environment(ShellState.self) private var shell

    private var shown: ArraySlice<ReviewItem> { items.prefix(limit ?? items.count) }

    var body: some View {
        Section {
            ForEach(shown) { item in
                ReviewRow(item: item)
            }
            if shown.count < items.count {
                Button { shell.push(.toReview) } label: {
                    HStack {
                        Text("Show All (\(items.count))")
                        Spacer()
                        Image(systemName: "chevron.right")
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(.tertiary)
                            .accessibilityHidden(true)
                    }
                }
            }
        } header: {
            if limit != nil {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("To review")
                    Text("\(items.count)")
                        .foregroundStyle(.secondary)
                }
                .id(Self.anchor)
            }
        }
        .headerProminence(.increased)
    }
}

private struct ReviewRow: View {
    let item: ReviewItem

    @Environment(\.openReviewItem) private var open
    @Environment(HeldTransactionsViewModel.self) private var held
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        HStack(spacing: Layout.rowSpacing) {
            IconTile(tint: Color(.systemOrange)) { _ in
                Image(systemName: symbol)
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 1)
                Text(detail)
                    .font(.footnote)
                    .foregroundStyle(isError ? Color.red : Color.secondary)
                    .lineLimit(dynamicTypeSize.isAccessibilitySize ? nil : 1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            trailing
        }
        .padding(.vertical, 4)
        .contentShape(.rect)
        .hoverEffect(.highlight)
        .onTapGesture { if isActionable { open(item) } }
        .listRowBackground(Color.cardFill)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(isActionable ? .isButton : [])
        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
            if case let .held(row) = item, held.decidingId == nil {
                if row.candidates.count == 1, let only = row.candidates.first {
                    Button("Same", systemImage: "link") { decide(row, .same(transactionId: only.id)) }
                        .tint(.green)
                }
                Button("Add", systemImage: "plus") { decide(row, .different) }
                    .tint(.gray)
            }
        }
    }

    @ViewBuilder
    private var trailing: some View {
        if case let .upload(upload) = item {
            switch upload.status {
            case .uploading, .processing:
                ProgressView()
            case .queued:
                Image(systemName: "icloud.slash")
                    .foregroundStyle(.secondary)
            case .ready, .failed:
                amountText
            }
        } else {
            amountText
        }
    }

    @ViewBuilder
    private var amountText: some View {
        if let amount {
            Text(amount)
                .monospacedDigit()
                .lineLimit(1)
        }
    }

    private var isActionable: Bool {
        guard case let .upload(upload) = item else { return true }
        return upload.status == .ready || upload.status == .failed
    }

    private var symbol: String {
        if case .upload = item { "receipt" } else { "building.columns" }
    }

    private var isError: Bool {
        if case let .upload(upload) = item { upload.status == .failed } else { false }
    }

    private var title: String {
        switch item {
        case let .upload(upload):
            switch upload.status {
            case .failed: "Receipt couldn't be read"
            case .ready: upload.summary?.description ?? "Receipt"
            case .queued, .uploading, .processing: "Receipt"
            }
        case let .held(row):
            row.description
        }
    }

    private var detail: String {
        switch item {
        case let .upload(upload):
            switch upload.status {
            case .queued: "Waiting for connection"
            case .uploading: "Uploading…"
            case .processing: "Reading receipt…"
            case .failed: upload.errorMessage ?? "Tap to retry"
            case .ready: (["Receipt"] + [readyDetail(upload)].compactMap { $0 }).joined(separator: " · ")
            }
        case let .held(row):
            switch row.candidates.count {
            case 0: "New · its match is gone"
            case 1: "Same as \(row.candidates[0].description ?? "a transaction"), \(ImportDates.date(row.candidates[0].date))?"
            default: "Already recorded? \(row.candidates.count) possible matches"
            }
        }
    }

    private var amount: String? {
        switch item {
        case let .upload(upload):
            guard upload.status == .ready, let summary = upload.summary, let total = summary.total else { return nil }
            return TransactionAmountPresentation.format(total, unit: summary.ticker ?? "", signed: true)
        case let .held(row):
            return row.amountDisplay
        }
    }

    private func readyDetail(_ upload: QuickUploadUiItem) -> String? {
        guard let summary = upload.summary else { return nil }
        guard upload.proposalType == .transactionGroup else { return summary.date }
        let lines = summary.lineCount == 1 ? "1 item" : "\(summary.lineCount) items"
        return [lines, summary.category].compactMap { $0 }.joined(separator: " · ")
    }

    private func decide(_ row: HeldTransaction, _ decision: HeldTransactionDecision) {
        Task { await held.decide(row, decision: decision) }
    }
}

struct ReviewPresentations: ViewModifier {
    @State private var heldId: String?
    @State private var failedUpload: QuickUploadUiItem?
    @Environment(QuickUploadViewModel.self) private var quickUploads
    @Environment(ShellState.self) private var shell

    func body(content: Content) -> some View {
        content
            .environment(\.openReviewItem, open)
            .sheet(isPresented: Binding(get: { heldId != nil }, set: { if !$0 { heldId = nil } })) {
                if let heldId {
                    HeldDecisionSheet(heldId: heldId)
                }
            }
            .alert(
                "Receipt couldn't be read",
                isPresented: Binding(get: { failedUpload != nil }, set: { if !$0 { failedUpload = nil } }),
                presenting: failedUpload
            ) { upload in
                Button("Retry") { quickUploads.retry(id: upload.id) }
                Button("Dismiss Receipt", role: .destructive) { Task { await quickUploads.dismiss(id: upload.id) } }
                Button("Cancel", role: .cancel) { }
            } message: { upload in
                Text(upload.errorMessage ?? "Something went wrong while reading it.")
            }
    }

    private func open(_ item: ReviewItem) {
        switch item {
        case let .upload(upload) where upload.status == .ready:
            switch upload.proposalType {
            case .transactionGroup:
                shell.push(.createTransactionGroup(quickUploadId: upload.id, fromSelection: false))
            case .transaction, nil:
                shell.push(.createTransaction(typeKey: TransactionTypeCatalog.regular.key, quickUploadId: upload.id))
            }
        case let .upload(upload):
            failedUpload = upload
        case let .held(row):
            heldId = row.id
        }
    }
}

private struct HeldDecisionSheet: View {
    let heldId: String
    @State private var selectedId: String?
    @State private var height: CGFloat = 400
    @Environment(HeldTransactionsViewModel.self) private var model
    @Environment(\.dismiss) private var dismiss

    private var held: HeldTransaction? { model.items.first { $0.id == heldId } }

    var body: some View {
        ScrollView {
            if let held {
                content(held)
                    .padding(20)
                    .onGeometryChange(for: CGFloat.self) { $0.size.height.rounded() } action: { height = $0 }
            }
        }
        .scrollBounceBehavior(.basedOnSize)
        .presentationDetents([.height(height)])
        .presentationDragIndicator(.visible)
        .onChange(of: held == nil) { _, gone in
            if gone { dismiss() }
        }
    }

    private func content(_ held: HeldTransaction) -> some View {
        let candidate = held.candidates.first { $0.id == selectedId } ?? held.candidates.first
        let enabled = model.decidingId == nil
        let subject = "\(held.description), \(held.amountDisplay)"
        return VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(candidate == nil ? "Add this payment?" : "Already in Sverto?")
                        .font(.title3.weight(.semibold))
                        .accessibilityAddTraits(.isHeader)
                    Text([ConnectorNames.providerName(held.providerKind), held.accountName].filter { !$0.isEmpty }.joined(separator: " · "))
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Button("Close", systemImage: "xmark") { dismiss() }
                    .labelStyle(.iconOnly)
                    .buttonStyle(.glass)
                    .buttonBorderShape(.circle)
            }

            ReviewTile(
                symbol: "building.columns",
                title: held.description,
                detail: ImportDates.date(held.date),
                amount: held.amountDisplay
            )

            if held.candidates.isEmpty {
                Text("It looked like a transaction you had, but that one was deleted or already matched another payment from this bank account.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                VStack(alignment: .leading, spacing: 6) {
                    Text(held.candidates.count == 1 ? "Possible match" : "Possible matches")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(.secondary)
                    if held.candidates.count == 1, let only = held.candidates.first {
                        ReviewTile(symbol: "checkmark.circle", title: only.description ?? "No description", detail: only.detail, amount: only.amountDisplay)
                    } else {
                        VStack(spacing: 0) {
                            ForEach(held.candidates, id: \.id) { option in
                                if option.id != held.candidates.first?.id { Divider().padding(.leading, 14) }
                                Button { selectedId = option.id } label: {
                                    HStack(spacing: 12) {
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(option.description ?? "No description")
                                            Text(option.detail)
                                                .font(.footnote)
                                                .foregroundStyle(.secondary)
                                        }
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        Text(option.amountDisplay)
                                            .monospacedDigit()
                                        Image(systemName: "checkmark")
                                            .font(.body.weight(.semibold))
                                            .foregroundStyle(.tint)
                                            .opacity(option.id == candidate?.id ? 1 : 0)
                                            .accessibilityHidden(true)
                                    }
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 10)
                                    .contentShape(.rect)
                                }
                                .buttonStyle(.plain)
                                .disabled(!enabled)
                                .accessibilityAddTraits(option.id == candidate?.id ? .isSelected : [])
                            }
                        }
                        .background(Color(.tertiarySystemFill), in: .rect(cornerRadius: 16))
                    }
                }
            }

            VStack(spacing: 8) {
                if let candidate {
                    Button { decide(held, .same(transactionId: candidate.id)) } label: {
                        Text("Same Transaction").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .accessibilityLabel("Same transaction: \(subject)")
                    Button { decide(held, .different) } label: {
                        Text("Add as New").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                    .accessibilityLabel("Add as new: \(subject)")
                } else {
                    Button { decide(held, .different) } label: {
                        Text("Add It").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .accessibilityLabel("Add it: \(subject)")
                }
            }
            .controlSize(.large)
            .buttonBorderShape(.capsule)
            .disabled(!enabled)
            .overlay {
                if model.decidingId == held.id {
                    ProgressView().accessibilityLabel("Saving your choice")
                }
            }
        }
    }

    private func decide(_ held: HeldTransaction, _ decision: HeldTransactionDecision) {
        Task { await model.decide(held, decision: decision) }
    }
}

private struct ReviewTile: View {
    let symbol: String
    let title: String
    let detail: String
    let amount: String

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: symbol)
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .lineLimit(2)
                Text(detail)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Text(amount)
                .monospacedDigit()
        }
        .padding(14)
        .background(Color(.tertiarySystemFill), in: .rect(cornerRadius: 16))
        .accessibilityElement(children: .combine)
    }
}

private extension TransactionCandidate {
    var detail: String {
        ([ImportDates.date(date)] + [categoryName].compactMap { $0 }).joined(separator: " · ")
    }
}
