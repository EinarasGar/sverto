#[cfg(feature = "backend")]
use business::dtos::accounts::account_deletion_preview_dto::AccountDeletionPreviewDto;
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct GetAccountDeletionPreviewResponseViewModel {
    /// Transactions whose every entry is in the account.
    pub erased_transactions: usize,
    /// Transactions shared with other accounts, rewritten to keep only their side.
    pub replaced_transactions: usize,
    /// Asset moves into other accounts that become Asset Transfer In, priced at market value.
    pub repriced_transfers: usize,
    /// The account is a property's own account, so the property and its asset go with it.
    pub deletes_property: bool,
}

#[cfg(feature = "backend")]
impl From<AccountDeletionPreviewDto> for GetAccountDeletionPreviewResponseViewModel {
    fn from(dto: AccountDeletionPreviewDto) -> Self {
        Self {
            erased_transactions: dto.erased_transactions,
            replaced_transactions: dto.replaced_transactions,
            repriced_transfers: dto.repriced_transfers,
            deletes_property: dto.deletes_property,
        }
    }
}
