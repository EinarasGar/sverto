use std::convert::Infallible;

use axum::{
    extract::Path,
    http::StatusCode,
    response::sse::{Event, KeepAlive, Sse},
    Json,
};
use futures::Stream;
use itertools::Itertools;
use serde::Deserialize;
use shared::view_models::transactions::validation::Validatable;
use uuid::Uuid;

use business::dtos::ai_quick_upload_dto::QuickUploadNotification;
use business::dtos::transaction_dto::TransactionDto;
use dal::query_params::ai_conversation_params::QuickUploadStatus;

use crate::{
    auth::AuthenticatedUserId,
    converters::{
        extract_ids_from_proposal, transaction_dtos_to_account_ids_hashset,
        transaction_dtos_to_asset_ids_hashset, transaction_dtos_to_category_ids_hashset,
    },
    errors::ApiError,
    extractors::ValidatedJson,
    states::{
        AccountsServiceState, AiQuickUploadServiceState, AssetsServiceState, CategoryServiceState,
    },
    view_models::{
        accounts::base_models::account::IdentifiableAccountViewModel,
        ai::quick_upload::{
            CompleteQuickUploadRequestViewModel, CreateQuickUploadRequestViewModel,
            GetQuickUploadMatchesResponseViewModel, IdentifiableQuickUploadResponseViewModel,
            MergeQuickUploadRequestViewModel, QuickUploadLookupTables,
            QuickUploadMessageRequestViewModel, QuickUploadMessageResponseViewModel,
            QuickUploadResponseViewModel,
        },
        assets::base_models::asset::IdentifiableAssetViewModel,
        categories::base_models::category::IdentifiableCategoryViewModel,
        transactions::base_models::metadata_lookup::MetadataLookupTables,
    },
};

#[derive(Deserialize)]
pub(crate) struct QuickUploadIdPath {
    quick_upload_id: Uuid,
}

#[utoipa::path(
    post,
    path = "/api/users/{user_id}/ai/quick-upload",
    tag = "AI Quick Upload",
    request_body(content = CreateQuickUploadRequestViewModel),
    responses(
        (status = 201, description = "Quick upload created.", body = IdentifiableQuickUploadResponseViewModel),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn create_quick_upload(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    ValidatedJson(body): ValidatedJson<CreateQuickUploadRequestViewModel>,
) -> Result<(StatusCode, Json<IdentifiableQuickUploadResponseViewModel>), ApiError> {
    let dto = service
        .create_quick_upload(user_id, body.file_id)
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok((StatusCode::CREATED, Json(dto.into())))
}

#[utoipa::path(
    get,
    path = "/api/users/{user_id}/ai/quick-upload",
    tag = "AI Quick Upload",
    responses(
        (status = 200, description = "List of quick uploads.", body = Vec<IdentifiableQuickUploadResponseViewModel>),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id))]
pub async fn list_quick_uploads(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    CategoryServiceState(category_service): CategoryServiceState,
) -> Result<Json<Vec<IdentifiableQuickUploadResponseViewModel>>, ApiError> {
    let dtos = service
        .get_quick_uploads(user_id, true)
        .await
        .map_err(ApiError::from_anyhow)?;

    let ids = dtos
        .iter()
        .map(|dto| {
            extract_ids_from_proposal(dto.proposal_type.as_ref(), dto.proposal_data.as_ref())
        })
        .collect_vec();

    let (assets, accounts, categories) = tokio::try_join!(
        asset_service.get_assets(
            ids.iter()
                .flat_map(|(_, assets, _)| assets.clone())
                .collect()
        ),
        accounts_service.get_accounts(
            ids.iter()
                .flat_map(|(accounts, _, _)| accounts.clone())
                .collect()
        ),
        category_service.get_categories(
            ids.iter()
                .flat_map(|(_, _, categories)| categories.clone())
                .collect()
        ),
    )?;
    let assets: Vec<IdentifiableAssetViewModel> = assets.into_iter().map_into().collect();
    let accounts: Vec<IdentifiableAccountViewModel> = accounts.into_iter().map_into().collect();
    let categories: Vec<IdentifiableCategoryViewModel> =
        categories.into_iter().map_into().collect();

    let uploads = dtos
        .into_iter()
        .zip(ids)
        .map(|(dto, (account_ids, asset_ids, category_ids))| {
            let mut upload: IdentifiableQuickUploadResponseViewModel = dto.into();
            upload.lookup_tables = QuickUploadLookupTables {
                assets: assets
                    .iter()
                    .filter(|asset| asset_ids.contains(&asset.asset_id.0))
                    .cloned()
                    .collect(),
                accounts: accounts
                    .iter()
                    .filter(|account| account_ids.contains(&account.account_id.0))
                    .cloned()
                    .collect(),
                categories: categories
                    .iter()
                    .filter(|category| category_ids.contains(&category.id.0))
                    .cloned()
                    .collect(),
            };
            upload
        })
        .collect();
    Ok(Json(uploads))
}

#[utoipa::path(
    get,
    path = "/api/users/{user_id}/ai/quick-upload/{quick_upload_id}",
    tag = "AI Quick Upload",
    responses(
        (status = 200, description = "Quick upload details.", body = QuickUploadResponseViewModel),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("quick_upload_id" = Uuid, Path, description = "Unique identifier of the quick upload."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn get_quick_upload(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    CategoryServiceState(category_service): CategoryServiceState,
) -> Result<Json<QuickUploadResponseViewModel>, ApiError> {
    let dto = service
        .get_quick_upload(quick_upload_id, user_id)
        .await
        .map_err(ApiError::from_anyhow)?;

    let (account_ids, asset_ids, category_ids) =
        extract_ids_from_proposal(dto.proposal_type.as_ref(), dto.proposal_data.as_ref());

    let (assets, accounts, categories) = tokio::try_join!(
        asset_service.get_assets(asset_ids),
        accounts_service.get_accounts(account_ids),
        category_service.get_categories(category_ids),
    )?;

    let mut vm: QuickUploadResponseViewModel = dto.into();
    vm.lookup_tables = QuickUploadLookupTables {
        assets: assets.into_iter().map_into().collect(),
        accounts: accounts.into_iter().map_into().collect(),
        categories: categories.into_iter().map_into().collect(),
    };

    Ok(Json(vm))
}

#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn subscribe(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
) -> Result<Sse<impl Stream<Item = Result<Event, Infallible>>>, ApiError> {
    let dto = service
        .get_quick_upload(quick_upload_id, user_id)
        .await
        .map_err(ApiError::from_anyhow)?;

    let is_terminal = dto.status.is_terminal();
    let vm: QuickUploadResponseViewModel = dto.into();
    let current_data = serde_json::to_string(&vm).unwrap_or_default();

    let mut rx = service.subscribe(quick_upload_id).await;

    let stream = async_stream::stream! {
        yield Ok(Event::default().event("state").data(current_data));
        if is_terminal {
            yield Ok(Event::default().event("done").data(""));
            return;
        }

        while let Ok(event) = rx.recv().await {
            if let Ok(notification) = serde_json::from_value::<QuickUploadNotification>(event.payload) {
                let is_terminal = matches!(notification, QuickUploadNotification::Done | QuickUploadNotification::Error { .. });
                match notification {
                    QuickUploadNotification::Status { step } => {
                        yield Ok(Event::default().event("status").data(
                            serde_json::json!({"step": step}).to_string()
                        ));
                    }
                    QuickUploadNotification::Proposal { proposal_type, data } => {
                        yield Ok(Event::default().event("proposal").data(
                            serde_json::json!({"proposal_type": proposal_type, "data": data}).to_string()
                        ));
                    }
                    QuickUploadNotification::Error { error } => {
                        let vm = shared::view_models::ai::errors::AiErrorViewModel::from(error);
                        yield Ok(Event::default().event("error").data(
                            serde_json::to_string(&vm).unwrap_or_else(|_| "{}".to_string())
                        ));
                    }
                    QuickUploadNotification::Done => {
                        yield Ok(Event::default().event("done").data(""));
                    }
                }
                if is_terminal { break; }
            }
        }
    };

    Ok(Sse::new(stream).keep_alive(KeepAlive::default()))
}

#[utoipa::path(
    post,
    path = "/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/message",
    tag = "AI Quick Upload",
    request_body(content = QuickUploadMessageRequestViewModel),
    responses(
        (status = 202, description = "Correction enqueued.", body = QuickUploadMessageResponseViewModel),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("quick_upload_id" = Uuid, Path, description = "Unique identifier of the quick upload."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn send_correction(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    ValidatedJson(body): ValidatedJson<QuickUploadMessageRequestViewModel>,
) -> Result<(StatusCode, Json<QuickUploadMessageResponseViewModel>), ApiError> {
    service
        .enqueue_correction(quick_upload_id, user_id, body.message)
        .await
        .map_err(ApiError::from_anyhow)?;

    Ok((
        StatusCode::ACCEPTED,
        Json(QuickUploadMessageResponseViewModel {
            status: QuickUploadStatus::Processing.to_string(),
        }),
    ))
}

#[utoipa::path(
    post,
    path = "/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/retry",
    tag = "AI Quick Upload",
    responses(
        (status = 204, description = "Quick upload re-enqueued for processing."),
        (status = 409, description = "Quick upload is not in a retryable state."),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("quick_upload_id" = Uuid, Path, description = "Unique identifier of the quick upload."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn retry_quick_upload(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
) -> Result<StatusCode, ApiError> {
    let retried = service
        .retry(quick_upload_id, user_id)
        .await
        .map_err(ApiError::from_anyhow)?;
    if !retried {
        return Err(ApiError::Conflict(
            "Quick upload is not in a retryable state".to_string(),
        ));
    }
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/complete",
    tag = "AI Quick Upload",
    responses(
        (status = 204, description = "Quick upload completed."),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("quick_upload_id" = Uuid, Path, description = "Unique identifier of the quick upload."),
    ),
    request_body(content = CompleteQuickUploadRequestViewModel),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn complete(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    ValidatedJson(body): ValidatedJson<CompleteQuickUploadRequestViewModel>,
) -> Result<StatusCode, ApiError> {
    service
        .complete(quick_upload_id, user_id, body.accepted)
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(StatusCode::NO_CONTENT)
}

/// List Quick Upload Matches
///
/// Lists the ledger transactions this receipt may already be, best match first: individual
/// transactions whose amount equals the receipt's total exactly. Merging into one of them splits
/// it into the receipt's lines instead of adding a new transaction.
#[utoipa::path(
    get,
    path = "/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/matches",
    tag = "AI Quick Upload",
    responses(
        (status = 200, description = "Ledger transactions the receipt may already be.", body = GetQuickUploadMatchesResponseViewModel),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("quick_upload_id" = Uuid, Path, description = "Unique identifier of the quick upload."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn list_quick_upload_matches(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    AssetsServiceState(asset_service): AssetsServiceState,
    AccountsServiceState(accounts_service): AccountsServiceState,
    CategoryServiceState(category_service): CategoryServiceState,
) -> Result<Json<GetQuickUploadMatchesResponseViewModel>, ApiError> {
    let matches = service
        .ledger_matches(quick_upload_id, user_id)
        .await
        .map_err(ApiError::from_anyhow)?;
    let refs: Vec<&TransactionDto> = matches.iter().collect();
    let (assets, accounts, categories) = tokio::try_join!(
        asset_service.get_assets(transaction_dtos_to_asset_ids_hashset(&refs)),
        accounts_service.get_accounts(transaction_dtos_to_account_ids_hashset(&refs)),
        category_service.get_categories(transaction_dtos_to_category_ids_hashset(&refs)),
    )?;
    Ok(Json(GetQuickUploadMatchesResponseViewModel {
        matches: matches.into_iter().map(Into::into).collect(),
        lookup_tables: MetadataLookupTables {
            assets: assets.into_iter().map_into().collect(),
            accounts: accounts.into_iter().map_into().collect(),
            categories: categories.into_iter().map_into().collect(),
        },
    }))
}

/// Merge Quick Upload Into A Transaction
///
/// Accepts the receipt into an existing ledger transaction instead of adding a new one. The
/// transaction keeps its account, currency and where it came from; it takes the receipt's date
/// and becomes a group of the receipt's lines, which must add up exactly to its amount.
#[utoipa::path(
    post,
    path = "/api/users/{user_id}/ai/quick-upload/{quick_upload_id}/merge",
    tag = "AI Quick Upload",
    request_body(content = MergeQuickUploadRequestViewModel),
    responses(
        (status = 204, description = "The receipt was merged into the transaction."),
    ),
    params(
        ("user_id" = Uuid, Path, description = "Unique identifier of the user."),
        ("quick_upload_id" = Uuid, Path, description = "Unique identifier of the quick upload."),
    ),
    security(("auth_token" = []))
)]
#[tracing::instrument(level = "info", skip_all, fields(user_id = %user_id, quick_upload_id = %quick_upload_id))]
pub async fn merge_quick_upload(
    AuthenticatedUserId(user_id): AuthenticatedUserId,
    Path(QuickUploadIdPath { quick_upload_id }): Path<QuickUploadIdPath>,
    AiQuickUploadServiceState(service): AiQuickUploadServiceState,
    ValidatedJson(body): ValidatedJson<MergeQuickUploadRequestViewModel>,
) -> Result<StatusCode, ApiError> {
    body.validate()?;
    service
        .merge(quick_upload_id, user_id, body.into())
        .await
        .map_err(ApiError::from_anyhow)?;
    Ok(StatusCode::NO_CONTENT)
}
