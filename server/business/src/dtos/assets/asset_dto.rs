use dal::models::asset_models::Asset;

use super::{asset_id_dto::AssetIdDto, asset_type_dto::AssetTypeDto};

pub struct AssetDto {
    pub asset_type: AssetTypeDto,
    pub name: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub currency: Option<String>,
    pub id: AssetIdDto,
}

impl From<Asset> for AssetDto {
    fn from(p: Asset) -> Self {
        Self {
            asset_type: AssetTypeDto {
                name: p.asset_type_name,
                id: p.asset_type,
            },
            name: p.asset_name,
            ticker: p.ticker,
            exchange: p.exchange,
            currency: p.base_ticker,
            id: AssetIdDto(p.id),
        }
    }
}
