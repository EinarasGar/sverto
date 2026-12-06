import SvertoCore
import SwiftUI

struct AssetPositionSection: View {
    let overview: AssetOverviewState

    var body: some View {
        if overview.lots.isEmpty {
            Text("You don't hold this asset in any account.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.vertical, 8)
        } else {
            VStack(alignment: .leading, spacing: 12) {
                PositionSummary(overview: overview)
                SectionHeader("Positions (\(overview.lots.count) lots)")
                ForEach(Array(overview.lots.enumerated()), id: \.offset) { _, lot in
                    LotCard(lot: lot, baseTicker: overview.valueTicker, showAccount: true)
                }
            }
        }
    }
}

private struct PositionSummary: View {
    let overview: AssetOverviewState

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionHeader("My Position · \(overview.valueTicker)")
            Text(Money.format(overview.value, ticker: overview.valueTicker))
                .font(.largeTitle.weight(.bold))
                .monospacedDigit()
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityLabel("Position value")
                .accessibilityValue(Money.format(overview.value, ticker: overview.valueTicker))
            MetricGrid(items: [
                MetricItem(label: "Cost Basis", value: Money.format(overview.costBasis, ticker: overview.valueTicker)),
                MetricItem(
                    label: "Unrealized P&L",
                    value: Money.format(overview.unrealizedGains, ticker: overview.valueTicker, signed: true),
                    valueColor: overview.unrealizedGains >= 0 ? .gain : .loss
                ),
                MetricItem(label: "Units Held", value: AssetFormat.units(overview.units)),
            ])
        }
    }
}
