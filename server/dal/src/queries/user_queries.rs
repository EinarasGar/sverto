use sea_query::*;
use sea_query_sqlx::SqlxBinder;
use sqlx::types::Uuid;

use crate::{
    idens::asset_idens::AssetsIden,
    idens::transaction_idens::{TransactionGroupIden, TransactionIden},
    idens::user_idens::{
        ExternalIdentityMappingsIden, RefreshTokensIden, UserCredentialsIden,
        UserRoleAssignmentsIden, UserRolesIden, UsersIden,
    },
    models::user_models::AddUserModel,
};

use super::DbQueryWithValues;

#[macros::named_query]
pub fn insert_user(user: AddUserModel) -> DbQueryWithValues {
    Query::insert()
        .into_table(UsersIden::Table)
        .columns([UsersIden::Username, UsersIden::DefaultAsset])
        .values_panic([user.username.into(), user.default_asset.into()])
        .returning_col(UsersIden::Id)
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_user_auth_info(username: String) -> DbQueryWithValues {
    Query::select()
        .column((UsersIden::Table, UsersIden::Id))
        .column((UsersIden::Table, UsersIden::Username))
        .column((
            UserCredentialsIden::Table,
            UserCredentialsIden::PasswordHash,
        ))
        .expr_as(
            Expr::col((UserRolesIden::Table, UserRolesIden::RoleName)),
            Alias::new("user_role_name"),
        )
        .from(UsersIden::Table)
        .inner_join(
            UserCredentialsIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id))
                .equals((UserCredentialsIden::Table, UserCredentialsIden::UserId)),
        )
        .inner_join(
            UserRoleAssignmentsIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id)).equals((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::UserId,
            )),
        )
        .inner_join(
            UserRolesIden::Table,
            Expr::col((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::RoleId,
            ))
            .equals((UserRolesIden::Table, UserRolesIden::Id)),
        )
        .and_where(Expr::col(UsersIden::Username).eq(username))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_user_role(user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .column(UserRolesIden::Id)
        .expr_as(Expr::col(UserRolesIden::RoleName), Alias::new("name"))
        .from(UserRoleAssignmentsIden::Table)
        .inner_join(
            UserRolesIden::Table,
            Expr::col((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::RoleId,
            ))
            .equals((UserRolesIden::Table, UserRolesIden::Id)),
        )
        .and_where(
            Expr::col((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::UserId,
            ))
            .eq(user_id),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_user_basic_info(user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .column((UsersIden::Table, UsersIden::Id))
        .column((UsersIden::Table, UsersIden::Username))
        .column((UsersIden::Table, UsersIden::DefaultAsset))
        .column((UsersIden::Table, UsersIden::AiFeaturesEnabled))
        .from(UsersIden::Table)
        .and_where(Expr::col((UsersIden::Table, UsersIden::Id)).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_user_full_info(user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .column((UsersIden::Table, UsersIden::Id))
        .column((UsersIden::Table, UsersIden::Username))
        .column((UsersIden::Table, UsersIden::DefaultAsset))
        .column((UsersIden::Table, UsersIden::OnboardingVersion))
        .column((UsersIden::Table, UsersIden::AiFeaturesEnabled))
        .column((UserRolesIden::Table, UserRolesIden::RoleName))
        .expr_as(
            Expr::col((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::RoleId,
            )),
            Alias::new("role_id"),
        )
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Ticker)),
            Alias::new("default_ticker"),
        )
        .from(UsersIden::Table)
        .inner_join(
            UserRoleAssignmentsIden::Table,
            Expr::col((UsersIden::Table, UsersIden::Id)).equals((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::UserId,
            )),
        )
        .inner_join(
            UserRolesIden::Table,
            Expr::col((
                UserRoleAssignmentsIden::Table,
                UserRoleAssignmentsIden::RoleId,
            ))
            .equals((UserRolesIden::Table, UserRolesIden::Id)),
        )
        .left_join(
            AssetsIden::Table,
            Expr::col((UsersIden::Table, UsersIden::DefaultAsset))
                .equals((AssetsIden::Table, AssetsIden::Id)),
        )
        .and_where(Expr::col((UsersIden::Table, UsersIden::Id)).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_user_credentials(user_id: Uuid, password_hash: String) -> DbQueryWithValues {
    Query::insert()
        .into_table(UserCredentialsIden::Table)
        .columns([
            UserCredentialsIden::UserId,
            UserCredentialsIden::PasswordHash,
        ])
        .values_panic([user_id.into(), password_hash.into()])
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_user_role_assignment(user_id: Uuid, role_id: i32) -> DbQueryWithValues {
    Query::insert()
        .into_table(UserRoleAssignmentsIden::Table)
        .columns([
            UserRoleAssignmentsIden::UserId,
            UserRoleAssignmentsIden::RoleId,
        ])
        .values_panic([user_id.into(), role_id.into()])
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_user_by_external_id(provider: String, external_user_id: String) -> DbQueryWithValues {
    Query::select()
        .expr_as(
            Expr::col((UsersIden::Table, UsersIden::Id)),
            Alias::new("user_id"),
        )
        .column((UsersIden::Table, UsersIden::Username))
        .from(ExternalIdentityMappingsIden::Table)
        .inner_join(
            UsersIden::Table,
            Expr::col((
                ExternalIdentityMappingsIden::Table,
                ExternalIdentityMappingsIden::UserId,
            ))
            .equals((UsersIden::Table, UsersIden::Id)),
        )
        .and_where(
            Expr::col((
                ExternalIdentityMappingsIden::Table,
                ExternalIdentityMappingsIden::Provider,
            ))
            .eq(provider),
        )
        .and_where(
            Expr::col((
                ExternalIdentityMappingsIden::Table,
                ExternalIdentityMappingsIden::ExternalUserId,
            ))
            .eq(external_user_id),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_refresh_token(
    user_id: Uuid,
    token_hash: String,
    expires_at: sqlx::types::time::OffsetDateTime,
) -> DbQueryWithValues {
    Query::insert()
        .into_table(RefreshTokensIden::Table)
        .columns([
            RefreshTokensIden::UserId,
            RefreshTokensIden::TokenHash,
            RefreshTokensIden::ExpiresAt,
        ])
        .values_panic([user_id.into(), token_hash.into(), expires_at.into()])
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_refresh_token(token_hash: String) -> DbQueryWithValues {
    Query::delete()
        .from_table(RefreshTokensIden::Table)
        .and_where(Expr::col(RefreshTokensIden::TokenHash).eq(token_hash))
        .returning(
            Query::returning().columns([RefreshTokensIden::UserId, RefreshTokensIden::ExpiresAt]),
        )
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_all_refresh_tokens_for_user(user_id: Uuid) -> DbQueryWithValues {
    Query::delete()
        .from_table(RefreshTokensIden::Table)
        .and_where(Expr::col(RefreshTokensIden::UserId).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_expired_refresh_tokens() -> DbQueryWithValues {
    Query::delete()
        .from_table(RefreshTokensIden::Table)
        .and_where(Expr::col(RefreshTokensIden::ExpiresAt).lt(Expr::cust("NOW()")))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn insert_external_identity_mapping(
    provider: String,
    external_user_id: String,
    user_id: Uuid,
) -> DbQueryWithValues {
    Query::insert()
        .into_table(ExternalIdentityMappingsIden::Table)
        .columns([
            ExternalIdentityMappingsIden::Provider,
            ExternalIdentityMappingsIden::ExternalUserId,
            ExternalIdentityMappingsIden::UserId,
        ])
        .values_panic([provider.into(), external_user_id.into(), user_id.into()])
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_user_onboarding_info(user_id: Uuid) -> DbQueryWithValues {
    Query::select()
        .column((UsersIden::Table, UsersIden::Id))
        .column((UsersIden::Table, UsersIden::Username))
        .column((UsersIden::Table, UsersIden::DefaultAsset))
        .column((UsersIden::Table, UsersIden::OnboardingVersion))
        .column((UsersIden::Table, UsersIden::AiFeaturesEnabled))
        .expr_as(
            Expr::col((AssetsIden::Table, AssetsIden::Ticker)),
            Alias::new("default_ticker"),
        )
        .from(UsersIden::Table)
        .left_join(
            AssetsIden::Table,
            Expr::col((UsersIden::Table, UsersIden::DefaultAsset))
                .equals((AssetsIden::Table, AssetsIden::Id)),
        )
        .and_where(Expr::col((UsersIden::Table, UsersIden::Id)).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_user_default_asset(user_id: Uuid, asset_id: i32) -> DbQueryWithValues {
    Query::update()
        .table(UsersIden::Table)
        .value(UsersIden::DefaultAsset, asset_id)
        .and_where(Expr::col(UsersIden::Id).eq(user_id))
        .and_where(Expr::exists(
            Query::select()
                .expr(Expr::val(1))
                .from(AssetsIden::Table)
                .and_where(Expr::col((AssetsIden::Table, AssetsIden::Id)).eq(asset_id))
                .and_where(
                    Expr::col((AssetsIden::Table, AssetsIden::UserId))
                        .eq(user_id)
                        .or(Expr::col((AssetsIden::Table, AssetsIden::UserId)).is_null()),
                )
                .to_owned(),
        ))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_user_onboarding_version(user_id: Uuid, version: i32) -> DbQueryWithValues {
    Query::update()
        .table(UsersIden::Table)
        .value(UsersIden::OnboardingVersion, version)
        .and_where(Expr::col(UsersIden::Id).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn update_user_ai_features_enabled(user_id: Uuid, enabled: bool) -> DbQueryWithValues {
    Query::update()
        .table(UsersIden::Table)
        .value(UsersIden::AiFeaturesEnabled, enabled)
        .and_where(Expr::col(UsersIden::Id).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn get_external_identity_by_user(user_id: Uuid, provider: String) -> DbQueryWithValues {
    Query::select()
        .column(ExternalIdentityMappingsIden::ExternalUserId)
        .from(ExternalIdentityMappingsIden::Table)
        .and_where(Expr::col(ExternalIdentityMappingsIden::UserId).eq(user_id))
        .and_where(Expr::col(ExternalIdentityMappingsIden::Provider).eq(provider))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_transaction_groups_by_user(user_id: Uuid) -> DbQueryWithValues {
    let subquery = Query::select()
        .column(TransactionIden::GroupId)
        .from(TransactionIden::Table)
        .and_where(Expr::col(TransactionIden::UserId).eq(user_id))
        .and_where(Expr::col(TransactionIden::GroupId).is_not_null())
        .to_owned();

    Query::delete()
        .from_table(TransactionGroupIden::Table)
        .and_where(Expr::col(TransactionGroupIden::TransactionGroupId).in_subquery(subquery))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}

#[macros::named_query]
pub fn delete_user(user_id: Uuid) -> DbQueryWithValues {
    Query::delete()
        .from_table(UsersIden::Table)
        .and_where(Expr::col(UsersIden::Id).eq(user_id))
        .build_sqlx(PostgresQueryBuilder)
        .into()
}
