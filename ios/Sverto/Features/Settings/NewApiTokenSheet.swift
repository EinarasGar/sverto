import SwiftUI
import UIKit

struct NewApiTokenSheet: View {
    private static let maxNameLength = 100

    let onCreate: (String) async throws -> String

    @State private var name = ""
    @State private var secret: String?
    @State private var isCreating = false
    @State private var createError: String?
    @FocusState private var isNameFocused: Bool
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    private var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            Group {
                if let secret {
                    secretForm(secret)
                } else {
                    nameForm
                }
            }
            .navigationBarTitleDisplayMode(.inline)
        }
        .interactiveDismissDisabled(isCreating)
        .presentationDetents(dynamicTypeSize.isAccessibilitySize ? [.large] : [.medium, .large])
    }

    private var nameForm: some View {
        Form {
            if let createError {
                Section {
                    FormErrorRow(message: createError)
                }
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("Name")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                TextField("Name", text: $name)
                    .focused($isNameFocused)
                    .textInputAutocapitalization(.sentences)
                    .submitLabel(.done)
                    .onSubmit(create)
            }
        }
        .disabled(isCreating)
        .scrollDismissesKeyboard(.interactively)
        .navigationTitle("New token")
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancel") { dismiss() }
                    .tint(.primary)
                    .disabled(isCreating)
            }
            ToolbarItem(placement: .confirmationAction) {
                Button(action: create) {
                    if isCreating {
                        ProgressView()
                    } else {
                        Text("Create")
                    }
                }
                .disabled(trimmedName.isEmpty || isCreating)
                .accessibilityLabel("Create")
            }
        }
        .onChange(of: name) { _, newValue in
            if newValue.count > Self.maxNameLength {
                name = String(newValue.prefix(Self.maxNameLength))
            }
        }
        .onAppear { isNameFocused = true }
    }

    private func secretForm(_ secret: String) -> some View {
        Form {
            Section {
                Text(secret)
                    .font(.body.monospaced())
                    .textSelection(.enabled)
            } header: {
                Text("You won't be able to see it again.")
                    .textCase(nil)
            }
            Section {
                Button("Copy", systemImage: "doc.on.doc") {
                    UIPasteboard.general.string = secret
                }
            }
        }
        .navigationTitle("Copy your token")
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button("Done") { dismiss() }
            }
        }
    }

    private func create() {
        guard !trimmedName.isEmpty, !isCreating else { return }
        isNameFocused = false
        isCreating = true
        createError = nil
        let submittedName = trimmedName
        Task {
            defer { isCreating = false }
            do {
                secret = try await onCreate(submittedName)
            } catch {
                Haptics.error()
                createError = error.friendlyMessage
                AccessibilityNotification.Announcement(error.friendlyMessage).post()
            }
        }
    }
}
