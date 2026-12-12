import SvertoCore
import SwiftUI

struct AccountsSettingsScreen: View {
    @Environment(AppServices.self) private var services

    var body: some View {
        AccountsSettingsList(store: services.store)
    }
}

private struct AccountsSettingsList: View {
    @State private var model: AccountsSettingsViewModel
    @Environment(ShellState.self) private var shell
    @Environment(ToastCenter.self) private var toasts

    init(store: AppStore) {
        _model = State(initialValue: AccountsSettingsViewModel(store: store))
    }

    var body: some View {
        content
            .background(.screenBackground)
            .navigationTitle("Accounts")
            .navigationBarTitleDisplayMode(.inline)
            .task { await model.load() }
    }

    @ViewBuilder
    private var content: some View {
        if model.isLoading {
            ProgressView()
                .controlSize(.large)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        } else if let error = model.loadError, model.accounts.isEmpty {
            ContentUnavailableView {
                Label("Couldn't load accounts", systemImage: "exclamationmark.triangle")
            } description: {
                Text(error)
            } actions: {
                Button("Retry") { Task { await model.load() } }
                    .buttonStyle(.borderedProminent)
            }
        } else if model.accounts.isEmpty {
            ContentUnavailableView(
                "No accounts yet",
                systemImage: "building.columns",
                description: Text("Add an account to start tracking your balances.")
            )
        } else {
            List {
                Text("Hidden accounts leave your accounts list and account pickers. Their transactions still count in your net worth.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .listRowSeparator(.hidden)
                    .listRowBackground(Color.clear)
                ForEach(model.accounts, id: \.id) { account in
                    AccountVisibilityRow(
                        account: account,
                        isUpdating: model.updatingIds.contains(account.id),
                        onOpen: { open(account) },
                        onToggle: { Task { await toggle(account) } }
                    )
                    .listRowSeparator(.hidden)
                    .listRowBackground(Color.clear)
                }
            }
            .listStyle(.plain)
            .scrollContentBackground(.hidden)
            .refreshable { await model.load() }
        }
    }

    private func open(_ account: AccountListItem) {
        shell.push(.accountDetail(accountId: account.id, accountName: account.name, accountTypeId: account.accountTypeId))
    }

    private func toggle(_ account: AccountListItem) async {
        if let error = await model.toggleHidden(account) {
            toasts.showError(error)
        }
    }
}

private struct AccountVisibilityRow: View {
    let account: AccountListItem
    let isUpdating: Bool
    let onOpen: () -> Void
    let onToggle: () -> Void

    var body: some View {
        HStack(spacing: Layout.rowSpacing) {
            Button(action: onOpen) {
                HStack(spacing: Layout.rowSpacing) {
                    AccountTypeBadge(typeId: account.accountTypeId, size: 36)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(account.name)
                            .foregroundStyle(Color.primary)
                            .fixedSize(horizontal: false, vertical: true)
                        Text(subtitle)
                            .font(.subheadline)
                            .foregroundStyle(Color.secondary)
                    }
                    Spacer(minLength: 8)
                }
                .opacity(account.hidden ? 0.6 : 1)
                .contentShape(.rect)
            }
            .buttonStyle(.borderless)
            .accessibilityHint("Opens the account")
            Button(action: onToggle) {
                Image(systemName: account.hidden ? "eye.slash" : "eye")
                    .font(.body.weight(.medium))
                    .foregroundStyle(Color.secondary)
                    .frame(width: 44, height: 44)
                    .contentShape(.rect)
            }
            .buttonStyle(.borderless)
            .disabled(isUpdating)
            .accessibilityLabel(account.hidden ? "Show \(account.name)" : "Hide \(account.name)")
        }
    }

    private var subtitle: String {
        let type = AccountTypeVisuals.label(account.accountTypeId)
        return account.hidden ? "Hidden · \(type)" : type
    }
}
