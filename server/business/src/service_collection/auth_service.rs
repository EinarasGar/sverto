#[cfg(any(feature = "database", feature = "clerk"))]
use std::str::FromStr;

#[cfg(feature = "database")]
use dal::{
    models::user_models::{RefreshTokenModel, UserAuthModel},
    queries::user_queries::{self},
};

#[mockall_double::double]
use dal::database_context::MyraDb;
use dal::models::api_token_models::ApiTokenModel;
use dal::queries::api_token_queries;
use dal::query_params::get_api_tokens_params::GetApiTokensParams;

use crate::dtos::api_token_dto::{ApiTokenDto, CreatedApiTokenDto};
use crate::dtos::not_found_error_dto::BusinessNotFoundError;

#[cfg(any(feature = "database", feature = "clerk"))]
use crate::dtos::{auth_dto::ClaimsDto, user_role_dto::UserRoleEnumDto};

#[cfg(feature = "clerk")]
use crate::dtos::oauth_protected_resource_dto::OAuthProtectedResourceDto;

#[cfg(feature = "database")]
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};

#[cfg(feature = "database")]
use crate::dtos::refresh_token_error_dto::RefreshTokenError;

#[cfg(any(feature = "database", feature = "clerk"))]
use super::user_service::UsersService;

#[cfg(feature = "database")]
pub struct AuthService {
    jwt_keys: JwtKeys,
    db_context: MyraDb,
    user_service: UsersService,
}

#[cfg(feature = "database")]
struct JwtKeys {
    encoding: EncodingKey,
    decoding: DecodingKey,
}

#[cfg(feature = "database")]
impl JwtKeys {
    fn new(secret: &[u8]) -> Self {
        Self {
            encoding: EncodingKey::from_secret(secret),
            decoding: DecodingKey::from_secret(secret),
        }
    }
}

#[cfg(feature = "database")]
impl AuthService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        let secret = std::env::var("JWT_SECRET").expect("JWT_SECRET must be set");
        let jwt_keys = JwtKeys::new(secret.as_bytes());
        Self {
            db_context: providers.db.clone(),
            jwt_keys,
            user_service: UsersService::new(providers),
        }
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn get_auth_token(
        &self,
        username: String,
        password: String,
    ) -> anyhow::Result<String> {
        let query = user_queries::get_user_auth_info(username);
        let user_auth_info = self.db_context.fetch_one::<UserAuthModel>(query).await?;
        self.user_service
            .verify_user_password(password, user_auth_info.password_hash)?;
        let my_claims = ClaimsDto {
            sub: user_auth_info.id,
            exp: jsonwebtoken::get_current_timestamp() + 900,
            role: UserRoleEnumDto::from_str(&user_auth_info.user_role_name)?,
            username: user_auth_info.username,
        };
        let token = encode(&Header::default(), &my_claims, &self.jwt_keys.encoding)?;
        Ok(token)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub fn verify_auth_token(&self, token: String) -> anyhow::Result<ClaimsDto> {
        let token_message =
            decode::<ClaimsDto>(&token, &self.jwt_keys.decoding, &Validation::default())?;
        Ok(token_message.claims)
    }

    pub fn generate_refresh_token() -> String {
        use base64::engine::general_purpose::URL_SAFE_NO_PAD;
        use base64::Engine;
        use rand::RngExt;

        let mut bytes = [0u8; 32];
        rand::rng().fill(&mut bytes);
        URL_SAFE_NO_PAD.encode(bytes)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn create_refresh_token(
        &self,
        user_id: uuid::Uuid,
    ) -> anyhow::Result<(String, time::OffsetDateTime)> {
        let cleanup_query = user_queries::delete_expired_refresh_tokens();
        self.db_context.execute(cleanup_query).await?;

        let raw_token = Self::generate_refresh_token();
        let token_hash = Self::hash_token(&raw_token);
        let expires_at = time::OffsetDateTime::now_utc() + time::Duration::days(7);

        let query = user_queries::insert_refresh_token(user_id, token_hash, expires_at);
        self.db_context.execute(query).await?;

        Ok((raw_token, expires_at))
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn validate_and_rotate(
        &self,
        raw_token: &str,
    ) -> anyhow::Result<(String, String, time::OffsetDateTime)> {
        // Deleting the row is what consumes the token: of two overlapping
        // refreshes only one gets it back, so only one replacement is issued.
        self.db_context.start_transaction().await?;
        let query = user_queries::delete_refresh_token(Self::hash_token(raw_token));
        let stored = self
            .db_context
            .fetch_optional::<RefreshTokenModel>(query)
            .await?
            .ok_or(RefreshTokenError::Invalid)?;

        if stored.expires_at < time::OffsetDateTime::now_utc() {
            self.db_context.commit_transaction().await?;
            return Err(RefreshTokenError::Expired.into());
        }

        let access_token = self.issue_access_token(stored.user_id).await?;
        let (new_raw_token, new_expires_at) = self.create_refresh_token(stored.user_id).await?;
        self.db_context.commit_transaction().await?;

        Ok((access_token, new_raw_token, new_expires_at))
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn revoke_all_refresh_tokens(&self, user_id: uuid::Uuid) -> anyhow::Result<()> {
        let query = user_queries::delete_all_refresh_tokens_for_user(user_id);
        self.db_context.execute(query).await?;
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    async fn issue_access_token(&self, user_id: uuid::Uuid) -> anyhow::Result<String> {
        let user = self.user_service.get_full_user(user_id).await?;
        let my_claims = ClaimsDto {
            sub: user.id,
            exp: jsonwebtoken::get_current_timestamp() + 900,
            role: user.role.role,
            username: user.username,
        };
        let token = encode(&Header::default(), &my_claims, &self.jwt_keys.encoding)?;
        Ok(token)
    }
}

#[cfg(feature = "clerk")]
use std::collections::HashMap;
#[cfg(feature = "clerk")]
use std::sync::Arc;
#[cfg(feature = "clerk")]
use std::time::{Duration, Instant};
#[cfg(feature = "clerk")]
use tokio::sync::RwLock;
#[cfg(feature = "clerk")]
use uuid::Uuid;

#[cfg(feature = "clerk")]
struct CachedJwks {
    keys: serde_json::Value,
    fetched_at: Instant,
}

#[cfg(feature = "clerk")]
type CachedIdentity = (Uuid, String, Instant);

#[cfg(feature = "clerk")]
pub struct AuthService {
    db_context: MyraDb,
    user_service: UsersService,
    clerk_secret_key: String,
    jwks_cache: Arc<RwLock<Option<CachedJwks>>>,
    identity_cache: Arc<RwLock<HashMap<String, CachedIdentity>>>,
}

#[cfg(feature = "clerk")]
impl AuthService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        let clerk_secret_key = std::env::var("CLERK_SECRET_KEY")
            .expect("CLERK_SECRET_KEY must be set when using clerk auth feature");
        std::env::var("CLERK_PUBLISHABLE_KEY")
            .expect("CLERK_PUBLISHABLE_KEY must be set when using clerk auth feature");
        Self {
            db_context: providers.db.clone(),
            user_service: UsersService::new(providers),
            clerk_secret_key,
            jwks_cache: Arc::new(RwLock::new(None)),
            identity_cache: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    async fn get_jwks(&self) -> anyhow::Result<serde_json::Value> {
        {
            let cache = self.jwks_cache.read().await;
            if let Some(cached) = cache.as_ref() {
                if cached.fetched_at.elapsed() < Duration::from_secs(300) {
                    return Ok(cached.keys.clone());
                }
            }
        }

        let keys = self.fetch_jwks_from_clerk().await?;
        *self.jwks_cache.write().await = Some(CachedJwks {
            keys: keys.clone(),
            fetched_at: Instant::now(),
        });
        Ok(keys)
    }

    async fn fetch_jwks_from_clerk(&self) -> anyhow::Result<serde_json::Value> {
        let client = reqwest::Client::new();
        let jwks_response = client
            .get("https://api.clerk.com/v1/jwks")
            .header("Authorization", format!("Bearer {}", self.clerk_secret_key))
            .send()
            .await
            .map_err(|e| anyhow::anyhow!("Failed to fetch Clerk JWKS: {}", e))?;

        if !jwks_response.status().is_success() {
            return Err(anyhow::anyhow!(
                "Failed to fetch Clerk JWKS: endpoint returned status {}",
                jwks_response.status()
            ));
        }

        jwks_response
            .json()
            .await
            .map_err(|e| anyhow::anyhow!("Failed to parse Clerk JWKS: {}", e))
    }

    async fn resolve_internal_user(&self, clerk_user_id: &str) -> anyhow::Result<(Uuid, String)> {
        {
            let cache = self.identity_cache.read().await;
            if let Some((uuid, username, fetched_at)) = cache.get(clerk_user_id) {
                if fetched_at.elapsed() < Duration::from_secs(600) {
                    return Ok((*uuid, username.clone()));
                }
            }
        }

        use crate::dtos::add_user_dto::AddUserDto;
        use dal::models::external_identity_models::ExternalIdentityModel;
        use dal::queries::user_queries;

        let query =
            user_queries::get_user_by_external_id("clerk".to_string(), clerk_user_id.to_string());
        let existing_user = self
            .db_context
            .fetch_optional::<ExternalIdentityModel>(query)
            .await?;

        let result = match existing_user {
            Some(user) => (user.user_id, user.username),
            None => {
                let new_user = self
                    .user_service
                    .register_user(AddUserDto {
                        username: clerk_user_id.to_string(),
                        password: None,
                        default_asset: None,
                        assign_default_role: false,
                    })
                    .await?;

                let mapping_query = user_queries::insert_external_identity_mapping(
                    "clerk".to_string(),
                    clerk_user_id.to_string(),
                    new_user.id,
                );
                self.db_context.execute(mapping_query).await?;

                (new_user.id, new_user.username)
            }
        };

        const MAX_IDENTITY_CACHE_SIZE: usize = 10_000;

        let mut cache = self.identity_cache.write().await;
        if cache.len() >= MAX_IDENTITY_CACHE_SIZE {
            cache.retain(|_, (_, _, fetched_at)| fetched_at.elapsed() < Duration::from_secs(600));
        }
        cache.insert(
            clerk_user_id.to_string(),
            (result.0, result.1.clone(), Instant::now()),
        );
        Ok(result)
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn verify_clerk_token(&self, token: String) -> anyhow::Result<ClaimsDto> {
        let (header, claims) = self.verified_clerk_jwt(&token).await?;
        // Clerk signs OAuth access tokens, OIDC ID tokens and JWT-template
        // tokens with the same instance key. Only this header category marks a
        // session token; anything else must not be accepted as a user session.
        anyhow::ensure!(
            header["cat"].as_str() == Some(CLERK_SESSION_TOKEN_CATEGORY),
            "Token is not a Clerk session token"
        );
        anyhow::ensure!(
            claims["sts"].as_str() != Some("pending"),
            "Clerk session has pending tasks"
        );
        self.claims_for(&claims).await
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn verify_clerk_oauth_token(&self, token: String) -> anyhow::Result<ClaimsDto> {
        let (header, claims) = self.verified_clerk_jwt(&token).await?;
        anyhow::ensure!(
            is_oauth_access_token(&header),
            "Token is not an OAuth access token"
        );

        let resource = mcp_resource_url()?;
        let issued_for_resource = match &claims["aud"] {
            serde_json::Value::String(audience) => *audience == resource,
            serde_json::Value::Array(audiences) => audiences
                .iter()
                .any(|audience| audience.as_str() == Some(resource.as_str())),
            _ => false,
        };
        anyhow::ensure!(
            issued_for_resource,
            "OAuth access token audience {} does not include {resource}",
            claims["aud"]
        );

        self.claims_for(&claims).await
    }

    pub fn oauth_protected_resource() -> anyhow::Result<OAuthProtectedResourceDto> {
        let publishable_key = std::env::var("CLERK_PUBLISHABLE_KEY")
            .map_err(|_| anyhow::anyhow!("CLERK_PUBLISHABLE_KEY not set"))?;
        let resource = mcp_resource_url()?;

        use base64::Engine;
        let encoded_host = publishable_key
            .strip_prefix("pk_test_")
            .or_else(|| publishable_key.strip_prefix("pk_live_"))
            .ok_or_else(|| anyhow::anyhow!("CLERK_PUBLISHABLE_KEY is not a publishable key"))?
            .trim_end_matches('=')
            .replace('-', "+")
            .replace('_', "/");
        let decoded = base64::engine::general_purpose::STANDARD_NO_PAD
            .decode(encoded_host)
            .map_err(|e| anyhow::anyhow!("Failed to decode CLERK_PUBLISHABLE_KEY: {}", e))?;
        let frontend_api_host = String::from_utf8(decoded)?;
        let frontend_api_host = frontend_api_host
            .strip_suffix('$')
            .ok_or_else(|| anyhow::anyhow!("CLERK_PUBLISHABLE_KEY has no Frontend API host"))?;

        let path_start = resource
            .find("://")
            .and_then(|scheme_end| {
                resource[scheme_end + 3..]
                    .find('/')
                    .map(|path| scheme_end + 3 + path)
            })
            .unwrap_or(resource.len());
        let (origin, path) = resource.split_at(path_start);

        Ok(OAuthProtectedResourceDto {
            metadata_url: format!("{origin}/.well-known/oauth-protected-resource{path}"),
            authorization_server: format!("https://{frontend_api_host}"),
            resource,
        })
    }

    async fn verified_clerk_jwt(
        &self,
        token: &str,
    ) -> anyhow::Result<(serde_json::Value, serde_json::Value)> {
        use jsonwebtoken::{Algorithm, DecodingKey};

        // Clerk added non-string fields (oiat) to JWT headers, which breaks
        // jsonwebtoken::decode_header()'s HashMap<String, String> extras.
        use base64::Engine;
        let header: serde_json::Value = {
            let segment = token
                .split('.')
                .next()
                .ok_or_else(|| anyhow::anyhow!("Invalid JWT: no header segment"))?;
            let bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD
                .decode(segment)
                .map_err(|e| anyhow::anyhow!("Failed to decode JWT header: {}", e))?;
            serde_json::from_slice(&bytes)
                .map_err(|e| anyhow::anyhow!("Failed to parse JWT header: {}", e))?
        };
        let kid = header.get("kid").and_then(|v| v.as_str());

        let jwks = self.get_jwks().await?;
        let keys = jwks["keys"]
            .as_array()
            .ok_or_else(|| anyhow::anyhow!("Invalid JWKS format"))?;

        let key = if let Some(kid) = kid {
            keys.iter()
                .find(|k| k["kid"].as_str() == Some(kid))
                .ok_or_else(|| anyhow::anyhow!("No matching key found for the token's kid"))?
        } else {
            keys.first()
                .ok_or_else(|| anyhow::anyhow!("No keys in JWKS"))?
        };

        let decoding_key = DecodingKey::from_rsa_components(
            key["n"]
                .as_str()
                .ok_or_else(|| anyhow::anyhow!("Missing 'n' in JWK"))?,
            key["e"]
                .as_str()
                .ok_or_else(|| anyhow::anyhow!("Missing 'e' in JWK"))?,
        )
        .map_err(|e| anyhow::anyhow!("Failed to create decoding key: {}", e))?;

        let parts: Vec<&str> = token.splitn(4, '.').collect();
        if parts.len() != 3 {
            return Err(anyhow::anyhow!("Invalid JWT: expected 3 segments"));
        }
        let message = format!("{}.{}", parts[0], parts[1]);
        let signature_valid = jsonwebtoken::crypto::verify(
            parts[2],
            message.as_bytes(),
            &decoding_key,
            Algorithm::RS256,
        )
        .map_err(|e| anyhow::anyhow!("Clerk token signature verification failed: {}", e))?;
        anyhow::ensure!(signature_valid, "Clerk token signature verification failed");

        let payload_bytes = base64::engine::general_purpose::URL_SAFE_NO_PAD
            .decode(parts[1])
            .map_err(|e| anyhow::anyhow!("Failed to decode JWT payload: {}", e))?;
        let claims: serde_json::Value = serde_json::from_slice(&payload_bytes)
            .map_err(|e| anyhow::anyhow!("Failed to parse JWT claims: {}", e))?;

        let exp = claims["exp"].as_u64().unwrap_or(0);
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        if exp < now {
            return Err(anyhow::anyhow!("Clerk token expired"));
        }
        if let Some(not_before) = claims["nbf"].as_f64() {
            anyhow::ensure!(
                not_before <= (now + CLERK_CLOCK_SKEW_SECS) as f64,
                "Clerk token is not valid yet"
            );
        }

        Ok((header, claims))
    }

    async fn claims_for(&self, claims: &serde_json::Value) -> anyhow::Result<ClaimsDto> {
        let clerk_user_id = claims["sub"]
            .as_str()
            .ok_or_else(|| anyhow::anyhow!("Missing 'sub' claim in Clerk token"))?
            .to_string();

        let role = claims
            .get("public_metadata")
            .and_then(|m| m.get("role"))
            .and_then(|r| r.as_str())
            .unwrap_or("User");
        let user_role = UserRoleEnumDto::from_str(role).unwrap_or(UserRoleEnumDto::User);

        let (internal_user_id, username) = self.resolve_internal_user(&clerk_user_id).await?;

        Ok(ClaimsDto {
            sub: internal_user_id,
            exp: claims["exp"].as_u64().unwrap_or(0),
            role: user_role,
            username,
        })
    }
}

#[cfg(feature = "clerk")]
const CLERK_SESSION_TOKEN_CATEGORY: &str = "cl_B7d4PD111AAA";

#[cfg(feature = "clerk")]
const CLERK_CLOCK_SKEW_SECS: u64 = 5;

#[cfg(feature = "clerk")]
fn is_oauth_access_token(header: &serde_json::Value) -> bool {
    header["typ"].as_str().is_some_and(|typ| {
        typ.eq_ignore_ascii_case("at+jwt") || typ.eq_ignore_ascii_case("application/at+jwt")
    })
}

#[cfg(feature = "clerk")]
fn mcp_resource_url() -> anyhow::Result<String> {
    match std::env::var("MCP_RESOURCE_URL") {
        Ok(url) if !url.is_empty() => Ok(url),
        _ => Err(anyhow::anyhow!("MCP_RESOURCE_URL not set")),
    }
}

#[cfg(feature = "noauth")]
pub struct AuthService {
    db_context: MyraDb,
}

#[cfg(feature = "noauth")]
impl AuthService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        tracing::warn!(
            auth_provider = "noauth",
            "authentication disabled, all requests accepted without verification"
        );
        Self {
            db_context: providers.db.clone(),
        }
    }
}

const API_TOKEN_PREFIX: &str = "svt_";

impl AuthService {
    pub fn hash_token(token: &str) -> String {
        use sha2::{Digest, Sha256};
        let hash = Sha256::digest(token.as_bytes());
        hash.iter().map(|b| format!("{:02x}", b)).collect()
    }

    pub fn is_api_token(bearer: &str) -> bool {
        bearer.starts_with(API_TOKEN_PREFIX)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn create_api_token(
        &self,
        user_id: uuid::Uuid,
        name: String,
    ) -> anyhow::Result<CreatedApiTokenDto> {
        use base64::engine::general_purpose::URL_SAFE_NO_PAD;
        use base64::Engine;
        use rand::RngExt;

        let mut bytes = [0u8; 32];
        rand::rng().fill(&mut bytes);
        let secret = format!("{API_TOKEN_PREFIX}{}", URL_SAFE_NO_PAD.encode(bytes));

        let query = api_token_queries::insert_api_token(user_id, name, Self::hash_token(&secret));
        let model = self.db_context.fetch_one::<ApiTokenModel>(query).await?;

        Ok(CreatedApiTokenDto {
            token: model.into(),
            secret,
        })
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub async fn list_api_tokens(&self, user_id: uuid::Uuid) -> anyhow::Result<Vec<ApiTokenDto>> {
        let query = api_token_queries::get_api_tokens(GetApiTokensParams::all(user_id));
        let models = self.db_context.fetch_all::<ApiTokenModel>(query).await?;
        Ok(models.into_iter().map(ApiTokenDto::from).collect())
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, token_id = %token_id))]
    pub async fn delete_api_token(
        &self,
        user_id: uuid::Uuid,
        token_id: uuid::Uuid,
    ) -> anyhow::Result<()> {
        let query = api_token_queries::delete_api_token(user_id, token_id);
        if self.db_context.execute_with_rows_affected(query).await? == 0 {
            return Err(BusinessNotFoundError {
                message: "API token not found".to_string(),
            }
            .into());
        }
        Ok(())
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn resolve_api_token_user(&self, secret: &str) -> anyhow::Result<Option<uuid::Uuid>> {
        let query = api_token_queries::get_api_tokens(GetApiTokensParams::by_hash(
            Self::hash_token(secret),
        ));
        let model = self
            .db_context
            .fetch_optional::<ApiTokenModel>(query)
            .await?;
        Ok(model.map(|token| token.user_id))
    }
}
