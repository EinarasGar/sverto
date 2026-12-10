import SwiftUI

struct DiscardReceiptSection: View {
    let uploadId: String
    @State private var isConfirming = false
    @Environment(QuickUploadViewModel.self) private var quickUploads
    @Environment(ShellState.self) private var shell

    var body: some View {
        Section {
            Button("Discard Receipt", role: .destructive) { isConfirming = true }
                .modifier(dialog(.trigger))
                .modifier(dialog(.screen))
        }
    }

    private func dialog(_ source: DialogSource) -> some ViewModifier {
        ConfirmationDialog(source, title: "Discard receipt?", isPresented: $isConfirming) {
            Button("Discard Receipt", role: .destructive) {
                Task { await quickUploads.dismiss(id: uploadId) }
                shell.pop()
            }
            Button("Keep Receipt", role: .cancel) { }
        } message: {
            Text("This removes the receipt from your uploads.")
        }
    }
}
