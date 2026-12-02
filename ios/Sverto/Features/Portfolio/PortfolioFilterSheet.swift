import SvertoCore
import SwiftUI

struct PortfolioFilterSheet: View {
    let model: HomeViewModel

    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List {
                ForEach(model.state.filterGroups, id: \.kind) { group in
                    Section {
                        ForEach(group.rows, id: \.accountId) { row in
                            FilterRow(row: row, baseTicker: model.state.baseTicker) {
                                model.setHidden([row.accountId], hidden: !row.hidden)
                            }
                        }
                    } header: {
                        GroupHeader(group: group) { hidden in
                            model.setHidden(group.rows.map(\.accountId), hidden: hidden)
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("Show in portfolio")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Reset") { model.resetFilter() }
                        .disabled(!model.state.hasSavedFilter)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
            .sensoryFeedback(.selection, trigger: model.state.hiddenCount)
        }
        .presentationDetents([.medium, .large])
    }
}

extension PortfolioFilterGroupKind {
    var title: String {
        switch self {
        case .accounts: "Accounts"
        case .properties: "Properties"
        case .liabilities: "Liabilities"
        }
    }
}

private struct GroupHeader: View {
    let group: PortfolioFilterGroup
    let onSetHidden: (Bool) -> Void

    var body: some View {
        let hiddenRows = group.rows.filter(\.hidden).count
        let allShown = hiddenRows == 0
        let allHidden = hiddenRows == group.rows.count
        Button {
            onSetHidden(allShown)
        } label: {
            HStack(spacing: 8) {
                Image(systemName: allShown ? "checkmark.circle.fill" : allHidden ? "circle" : "minus.circle.fill")
                    .font(.body)
                    .foregroundStyle(allHidden ? AnyShapeStyle(.secondary) : AnyShapeStyle(.tint))
                    .accessibilityHidden(true)
                Text(group.kind.title)
            }
        }
        .foregroundStyle(Color.secondary)
        .accessibilityLabel(group.kind.title)
        .accessibilityValue(allShown ? "All shown" : allHidden ? "All hidden" : "Some hidden")
        .accessibilityHint(allShown ? "Hides the whole group" : "Shows the whole group")
    }
}

private struct FilterRow: View {
    let row: PortfolioFilterRow
    let baseTicker: String
    let onToggle: () -> Void

    var body: some View {
        Button(action: onToggle) {
            HStack(spacing: 12) {
                Image(systemName: row.hidden ? "circle" : "checkmark.circle.fill")
                    .font(.title3)
                    .foregroundStyle(row.hidden ? AnyShapeStyle(.secondary) : AnyShapeStyle(.tint))
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text(row.name)
                    if row.ownershipShare < 1 {
                        Text("\(PercentText.format(row.ownershipShare, signed: false, fractionDigits: 0)) yours")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    }
                }
                Spacer(minLength: 8)
                if let value = row.value {
                    Text(Money.format(value, ticker: baseTicker))
                        .monospacedDigit()
                } else {
                    Text("—")
                        .accessibilityLabel("No exchange rate")
                }
            }
            .foregroundStyle(row.hidden ? Color.secondary : Color.primary)
            .contentShape(.rect)
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isToggle)
        .accessibilityValue(row.hidden ? "Hidden" : "Shown")
    }
}
