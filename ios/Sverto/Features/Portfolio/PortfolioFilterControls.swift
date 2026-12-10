import SvertoCore
import SwiftUI

struct PortfolioFilterButton: View {
    let hiddenCount: UInt32
    let action: () -> Void

    var body: some View {
        Button("Filter portfolio", systemImage: "slider.horizontal.3", action: action)
            .labelStyle(.iconOnly)
            .buttonStyle(.glass)
            .buttonBorderShape(.circle)
            .controlSize(.large)
            .overlay(alignment: .topTrailing) {
                if hiddenCount > 0 {
                    Text("\(hiddenCount)")
                        .font(.caption2.weight(.semibold))
                        .monospacedDigit()
                        .foregroundStyle(.white)
                        .padding(.horizontal, 5)
                        .frame(minWidth: 18, minHeight: 18)
                        .background(.tint, in: Capsule())
                        .offset(x: -2, y: -2)
                        .accessibilityHidden(true)
                }
            }
            .accessibilityLabel(hiddenCount > 0 ? "Filter portfolio, \(hiddenCount) hidden" : "Filter portfolio")
    }
}
