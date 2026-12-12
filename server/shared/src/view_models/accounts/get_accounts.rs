#[cfg(feature = "backend")]
use business::dtos::accounts::full_account_dto::FullAccountDto;
use serde::{Deserialize, Serialize};

use crate::view_models::accounts::base_models::ownership_share::OwnershipShare;
use crate::view_models::assets::base_models::asset_id::AssetId;

use super::base_models::liquidity_type_id::RequiredLiquidityTypeId;
use super::base_models::{
    account::IdentifiableAccountViewModel, metadata_lookup::AccountMetadataLookupTables,
};

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct GetAccountsResponseViewModelRow {
    #[serde(flatten)]
    pub account: IdentifiableAccountViewModel,
    pub ownership_share: OwnershipShare,
    pub liquidity_type: RequiredLiquidityTypeId,
    pub suggested_currency: AssetId,
    #[serde(default)]
    pub hidden: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize, utoipa::ToSchema)]
pub struct GetAccountsResponseViewModel {
    pub accounts: Vec<GetAccountsResponseViewModelRow>,
    pub lookup_tables: AccountMetadataLookupTables,
}

#[cfg(feature = "backend")]
impl From<FullAccountDto> for GetAccountsResponseViewModelRow {
    fn from(account: FullAccountDto) -> Self {
        Self {
            liquidity_type: RequiredLiquidityTypeId(account.liquidity_type.id),
            ownership_share: OwnershipShare::from_trusted(account.ownership_share),
            suggested_currency: AssetId(account.suggested_currency.as_ref().map(|c| c.id)),
            hidden: account.hidden,
            account: account.into(),
        }
    }
}
