use sqlx::types::{time::OffsetDateTime, Decimal, Uuid};

#[derive(sqlx::FromRow, Debug)]
pub struct AssetWithMetadata {
    pub id: i32,
    pub asset_name: String,
    pub asset_type: i32,
    pub ticker: String,
    pub exchange: Option<String>,
    pub base_ticker: Option<String>,
    pub user_id: Option<Uuid>,
    pub base_pair_id: Option<i32>,
    pub asset_type_name: String,
    pub pairs: Option<Vec<i32>>,
}

#[derive(Clone, sqlx::FromRow, Debug)]
pub struct Asset {
    pub id: i32,
    pub asset_name: String,
    pub asset_type: i32,
    pub ticker: String,
    pub exchange: Option<String>,
    pub base_ticker: Option<String>,
    pub user_id: Option<Uuid>,
    pub asset_type_name: String,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetRaw {
    pub ticker: String,
    pub asset_name: String,
    pub asset_type: i32,
    pub id: i32,
    pub base_pair_id: Option<i32>,
    pub user_id: Option<Uuid>,
}

#[derive(sqlx::FromRow, Debug)]
pub struct VisibleAsset {
    pub id: i32,
    pub asset_name: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub base_ticker: Option<String>,
    pub asset_type: i32,
    pub held: bool,
}

pub struct InsertListedAsset {
    pub symbol: String,
    pub ticker: String,
    pub exchange: Option<String>,
    pub asset_name: String,
    pub asset_type: i32,
    pub isin: Option<String>,
    pub currency_ticker: String,
}

pub struct ListingVolume {
    pub symbol: String,
    pub volume: Decimal,
}

#[derive(sqlx::FromRow, Debug)]
pub struct ListedAssetModel {
    pub id: i32,
    pub asset_name: String,
    pub ticker: String,
}

pub struct InsertAsset {
    pub ticker: String,
    pub asset_name: String,
    pub asset_type: i32,
    pub base_pair_id: Option<i32>,
    pub user_id: Option<Uuid>,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetId {
    pub id: i32,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetPairId {
    pub id: i32,
}

pub struct AssetPairDate {
    pub pair1: i32,
    pub pair2: i32,
    pub date: OffsetDateTime,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetPairRateOption {
    pub pair1: i32,
    pub pair2: i32,
    pub rate: Option<Decimal>,
    pub recorded_at: Option<OffsetDateTime>,
}

#[derive(sqlx::FromRow, Debug, Clone)]
pub struct AssetPairRate {
    pub pair1: i32,
    pub pair2: i32,
    pub rate: Decimal,
    pub recorded_at: OffsetDateTime,
}

#[derive(sqlx::FromRow, Debug, Clone)]
pub struct AssetPairRateDate {
    pub pair1: i32,
    pub pair2: i32,
    pub avg_rate: Decimal,
    pub binned_date: OffsetDateTime,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetPairSharedMetadata {
    pub volume: Decimal,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetPairUserMetadata {
    pub exchange: Option<String>,
}

pub struct AssetPair {
    pub pair1: i32,
    pub pair2: i32,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetBasePair {
    pub id: i32,
    pub base_pair_id: i32,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetRate {
    pub rate: Decimal,
    pub recorded_at: OffsetDateTime,
}

#[derive(sqlx::FromRow, Debug, Clone)]
pub struct PairSymbolInfo {
    pub pair_id: i32,
    pub symbol1: Option<String>,
    pub ticker1: String,
    pub ticker2: String,
    pub asset_type1: i32,
    pub asset_type2: i32,
}

pub struct AssetPairRateInsert {
    pub pair_id: i32,
    pub rate: Decimal,
    pub recorded_at: OffsetDateTime,
}

#[derive(sqlx::FromRow, Debug)]
pub struct AssetTypeModel {
    pub id: i32,
    pub asset_type_name: String,
}

#[derive(Clone, sqlx::FromRow, Debug)]
pub struct HeldAssetPairDetailModel {
    pub pair_id: i32,
    pub asset_symbol: Option<String>,
    pub asset_ticker: String,
    pub base_ticker: String,
    pub asset_type: i32,
    pub base_asset_type: i32,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct AssetRefModel {
    pub id: i32,
    pub ticker: String,
    pub exchange: Option<String>,
    pub base_ticker: Option<String>,
    pub asset_name: String,
    pub isin: Option<String>,
    pub asset_type: i32,
    pub base_pair_id: Option<i32>,
}

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct ExchangeCurrencyModel {
    pub exchange: String,
    pub base_pair_id: i32,
    pub listings: i64,
}
