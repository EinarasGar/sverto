import SwiftUI
import SvertoCore

struct PortfolioContent: View {
    let model: HomeViewModel
    let onSelectHolding: (HoldingItem) -> Void
    let onSelectLiability: (LiabilityItem) -> Void

    @State private var selectedPeriod = ChartPeriod.defaultSelection
    @State private var width = CGFloat.infinity
    @State private var listScroll = RootScrollMemory()
    @State private var fold: CGRect?
    @State private var isFilterPresented = false
    @Environment(\.horizontalSizeClass) private var sizeClass

    private enum Phase {
        case loading
        case failed(String)
        case loaded
    }

    private var isEmpty: Bool {
        model.state.holdings.isEmpty && model.state.liabilities.isEmpty
    }

    private var phase: Phase {
        let state = model.state
        if state.isLoading, isEmpty {
            return .loading
        }
        if let error = state.error, isEmpty {
            return .failed(error)
        }
        return .loaded
    }

    private var chartPeriods: [ChartPeriodData] {
        model.state.chartData.filter { ChartPeriod(rawValue: $0.period) != nil }
    }

    private var hasChartArea: Bool {
        !chartPeriods.isEmpty || !isEmpty
    }

    private var showsChartColumn: Bool {
        guard sizeClass == .regular, width >= Layout.minListDetailWidth, case .loaded = phase else { return false }
        return hasChartArea
    }

    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            if showsChartColumn {
                VStack {
                    chart(plotOutset: 0)
                    Spacer(minLength: 0)
                }
                .padding(.horizontal, Layout.cardPadding + 4)
                .padding(.vertical, 8)
                .containerRelativeFrame(.horizontal) { length, _ in fold?.minX ?? length / 2 }
                .frame(maxHeight: .infinity)
                .background(.screenBackground)
                if let fold {
                    Color.screenBackground
                        .frame(width: fold.width)
                        .ignoresSafeArea()
                }
            }
            // Recreated when the chart moves in or out; reusing the list there left the large title hidden after launch.
            list
                .id(showsChartColumn)
                .environment(\.rootScroll, listScroll)
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width.rounded() } action: { width = $0 }
        .onVerticalFoldChange { fold = $0 }
        .sheet(isPresented: $isFilterPresented) {
            PortfolioFilterSheet(model: model)
        }
    }

    @ViewBuilder
    private func chart(plotOutset: CGFloat) -> some View {
        let state = model.state
        let isFiltered = state.hiddenCount > 0
        let caption = isFiltered ? "Filtered view" : nil
        let filterButton = state.filterGroups.isEmpty ? nil : AnyView(
            PortfolioFilterButton(hiddenCount: state.hiddenCount) { isFilterPresented = true }
        )
        let chips = isFiltered ? AnyView(
            PortfolioFilterChips(groups: state.filterGroups) { model.setHidden($0, hidden: false) }
        ) : nil
        if chartPeriods.isEmpty {
            ChartPlaceholder(
                total: Money.format(state.holdingsTotal + state.liabilitiesTotal, ticker: state.baseTicker),
                isUnavailable: state.chartUnavailable,
                plotOutset: plotOutset,
                caption: caption,
                headerTrailing: filterButton,
                headerFooter: chips
            )
        } else {
            ChartView(
                periods: chartPeriods,
                baseTicker: state.baseTicker,
                selectedPeriod: $selectedPeriod,
                plotOutset: plotOutset,
                caption: caption,
                headerTrailing: filterButton,
                headerFooter: chips
            )
        }
    }

    private var list: some View {
        List {
            switch phase {
            case .loading:
                PortfolioSkeleton()
                    .plainPortfolioRow()
            case let .failed(message):
                PortfolioErrorState(message: message) {
                    Task { await model.load() }
                }
                .plainPortfolioRow()
            case .loaded:
                if hasChartArea, !showsChartColumn {
                    // The caption sits in the cell's rounded top corner, which clips it at the default inset.
                    chart(plotOutset: Layout.cardPadding)
                        .plainPortfolioRow(top: model.state.hiddenCount > 0 ? 16 : 8)
                }
                if isEmpty {
                    ContentUnavailableView(
                        "No holdings yet",
                        systemImage: "chart.pie",
                        description: Text("Add accounts and transactions to see your holdings here.")
                    )
                    .plainPortfolioRow()
                } else {
                    HoldingsList(state: model.state, onSelectHolding: onSelectHolding, onSelectLiability: onSelectLiability)
                }
            }
        }
        .listStyle(.insetGrouped)
        .keepsRootScrollOffset()
        .refreshable { await model.refresh() }
    }
}

private extension View {
    func plainPortfolioRow(top: CGFloat = 8) -> some View {
        listRowBackground(Color.clear)
            .listRowSeparator(.hidden)
            .listRowInsets(EdgeInsets(top: top, leading: Layout.cardPadding, bottom: 8, trailing: Layout.cardPadding))
    }
}

private struct ChartPlaceholder: View {
    let total: String
    let isUnavailable: Bool
    let plotOutset: CGFloat
    let caption: String?
    let headerTrailing: AnyView?
    let headerFooter: AnyView?
    @Environment(\.horizontalSizeClass) private var sizeClass

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 8) {
                HStack(alignment: .top, spacing: 12) {
                    VStack(alignment: .leading, spacing: 4) {
                        if let caption {
                            Text(caption)
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                        Text(total)
                            .font(.largeTitle.weight(.semibold))
                            .monospacedDigit()
                        if !isUnavailable {
                            SkeletonBlock(width: 140, height: 16)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityElement(children: .combine)
                    headerTrailing
                }
                headerFooter
            }
            .padding(.horizontal, -plotOutset)
            if isUnavailable {
                ContentUnavailableView(
                    "Chart unavailable",
                    systemImage: "chart.xyaxis.line",
                    description: Text("Pull to refresh to try again.")
                )
                .frame(height: sizeClass == .regular ? 240 : 180)
            } else {
                ChartSkeleton(showHeadline: false, plotOutset: plotOutset)
            }
        }
    }
}
