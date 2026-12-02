import SvertoCore
import SwiftUI

struct PortfolioFilterButton: View {
    let hiddenCount: UInt32
    let action: () -> Void

    var body: some View {
        if hiddenCount > 0 {
            Button(action: action) {
                Label("\(hiddenCount)", systemImage: "slider.horizontal.3")
                    .labelStyle(.titleAndIcon)
                    .monospacedDigit()
            }
            .buttonStyle(.borderedProminent)
            .buttonBorderShape(.capsule)
            .controlSize(.large)
            .accessibilityLabel("Filter portfolio, \(hiddenCount) hidden")
        } else {
            Button("Filter portfolio", systemImage: "slider.horizontal.3", action: action)
                .labelStyle(.iconOnly)
                .buttonStyle(.bordered)
                .buttonBorderShape(.circle)
                .controlSize(.large)
        }
    }
}

struct PortfolioFilterChips: View {
    let groups: [PortfolioFilterGroup]
    let onShow: ([String]) -> Void

    private var chips: [(label: String, accountIds: [String])] {
        groups.flatMap { group -> [(label: String, accountIds: [String])] in
            let hiddenRows = group.rows.filter(\.hidden)
            if hiddenRows.count == group.rows.count {
                return [("\(group.kind.title) hidden", hiddenRows.map(\.accountId))]
            }
            return hiddenRows.map { ($0.name, [$0.accountId]) }
        }
    }

    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 8) {
                ForEach(chips, id: \.accountIds) { chip in
                    Button {
                        onShow(chip.accountIds)
                    } label: {
                        HStack(spacing: 6) {
                            Text(chip.label)
                                .lineLimit(1)
                            Image(systemName: "xmark")
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(.secondary)
                        }
                        .font(.subheadline)
                        .padding(.horizontal, 12)
                        .frame(minHeight: 32)
                        .background(Capsule().fill(.fill.tertiary))
                        .contentShape(Capsule())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(chip.label)
                    .accessibilityHint("Shows it again")
                }
            }
        }
        .scrollIndicators(.hidden)
        .scrollClipDisabled()
    }
}
