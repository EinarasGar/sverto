pub struct AccountDeletionPreviewDto {
    pub erased_transactions: usize,
    pub replaced_transactions: usize,
    pub repriced_transfers: usize,
    pub deletes_property: bool,
}
