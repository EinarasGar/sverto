import SwiftUI

struct CounterpartyField: View {
    let label: String
    let value: String
    let suggestions: [String]
    let focus: FocusState<FormField?>.Binding
    let onChange: (String) -> Void
    let onFocusChange: (Bool) -> Void
    let onPick: (String) -> Void

    private var isFocused: Bool { focus.wrappedValue == .counterparty }

    private var visibleSuggestions: [String] {
        guard isFocused else { return [] }
        let typed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return Array(suggestions.filter { $0.caseInsensitiveCompare(typed) != .orderedSame }.prefix(5))
    }

    private var text: Binding<String> {
        Binding(get: { value }, set: { onChange($0) })
    }

    var body: some View {
        HStack(spacing: Layout.rowSpacing) {
            Image(systemName: "person")
                .foregroundStyle(.secondary)
                .frame(width: 36, height: 36)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 4) {
                Text(label)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .accessibilityHidden(true)
                TextField(label, text: text, prompt: Text("Add a name"))
                    .textInputAutocapitalization(.words)
                    .autocorrectionDisabled()
                    .submitLabel(.done)
                    .focused(focus, equals: .counterparty)
                    .accessibilityLabel(label)
            }
        }
        .id(FormField.counterparty)
        .onChange(of: isFocused) { _, focused in onFocusChange(focused) }
        ForEach(visibleSuggestions, id: \.self) { name in
            Button {
                onPick(name)
                focus.wrappedValue = nil
            } label: {
                HStack(spacing: Layout.rowSpacing) {
                    Image(systemName: "clock.arrow.circlepath")
                        .foregroundStyle(.secondary)
                        .frame(width: 36)
                        .accessibilityHidden(true)
                    Text(name)
                        .lineLimit(1)
                }
            }
            .foregroundStyle(.primary)
            .accessibilityLabel(name)
            .accessibilityHint("Fills in \(label)")
        }
    }
}
