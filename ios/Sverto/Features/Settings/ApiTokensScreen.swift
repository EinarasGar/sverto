import SvertoCore
import SwiftUI
import UIKit

struct ApiTokensScreen: View {
    @Environment(AppServices.self) private var services

    var body: some View {
        ApiTokensList(store: services.store)
    }
}

private struct ApiTokensList: View {
    @State private var model: ApiTokensViewModel
    @State private var isCreatePresented = false
    @State private var tokenToRevoke: ApiToken?
    @State private var completedActions = 0
    @Environment(SessionCoordinator.self) private var session
    @Environment(ToastCenter.self) private var toasts
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    init(store: AppStore) {
        _model = State(initialValue: ApiTokensViewModel(store: store))
    }

    private var mcpServerUrl: String { "\(session.serverUrl)/mcp" }

    var body: some View {
        List {
            Section {
                McpServerUrlRow(url: mcpServerUrl)
            } header: {
                Text("For scripts and AI agents that use your Sverto data.")
                    .textCase(nil)
            }
            Section {
                if model.isLoading, model.tokens.isEmpty {
                    ProgressView().frame(maxWidth: .infinity)
                } else if model.tokens.isEmpty, model.error == nil {
                    EmptyState(title: "No API tokens.", systemImage: "key")
                        .listRowBackground(Color.clear)
                } else {
                    ForEach(model.tokens, id: \.id) { token in
                        ApiTokenRow(token: token) { tokenToRevoke = token }
                            .modifier(revokeDialog(.trigger, for: token))
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .animation(reduceMotion ? nil : .snappy, value: model.tokens)
        .navigationTitle("API tokens")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button {
                    isCreatePresented = true
                } label: {
                    ToolbarSymbol("New token", systemImage: "plus")
                }
                .tint(.primary)
                .accessibilityLabel("New token")
            }
        }
        .task { await model.load() }
        .refreshable { await model.load() }
        .toastOnError(model.error)
        .sheet(isPresented: $isCreatePresented) {
            NewApiTokenSheet { name in
                let secret = try await model.create(name: name)
                completedActions += 1
                return secret
            }
        }
        .modifier(revokeDialog(.screen))
        .sensoryFeedback(.success, trigger: completedActions)
    }

    private func revokeDialog(_ source: DialogSource, for row: ApiToken? = nil) -> some ViewModifier {
        ConfirmationDialog(
            source: source,
            title: "Revoke “\(tokenToRevoke?.name ?? "")”?",
            isPresented: Binding(
                get: { tokenToRevoke != nil && (row == nil || tokenToRevoke?.id == row?.id) },
                set: { if !$0 { tokenToRevoke = nil } }
            ),
            item: tokenToRevoke
        ) { token in
            Button("Revoke", role: .destructive) {
                Task { await revoke(token) }
            }
            Button("Cancel", role: .cancel) {}
        } message: { _ in
            Text("Anything using this token will stop working.")
        }
    }

    private func revoke(_ token: ApiToken) async {
        do {
            try await model.revoke(token)
            completedActions += 1
        } catch {
            toasts.showError(error.friendlyMessage)
        }
    }
}

private struct McpServerUrlRow: View {
    let url: String

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text("MCP server URL")
                Text(url)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .textSelection(.enabled)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button {
                UIPasteboard.general.string = url
            } label: {
                Image(systemName: "doc.on.doc")
            }
            .buttonStyle(.borderless)
            .accessibilityLabel("Copy")
        }
    }
}

private struct ApiTokenRow: View {
    let token: ApiToken
    let onRevoke: () -> Void
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some View {
        layout {
            VStack(alignment: .leading, spacing: 2) {
                Text(token.name)
                    .fixedSize(horizontal: false, vertical: true)
                Text("Created \(token.createdLabel)")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .monospacedDigit()
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button("Revoke", role: .destructive, action: onRevoke)
                .buttonStyle(.borderless)
        }
    }

    private var layout: AnyLayout {
        dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8))
            : AnyLayout(HStackLayout(spacing: 12))
    }
}
