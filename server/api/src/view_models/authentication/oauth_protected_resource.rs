use business::dtos::oauth_protected_resource_dto::OAuthProtectedResourceDto;
use serde::Serialize;

#[derive(Clone, Debug, Serialize)]
pub struct OAuthProtectedResourceViewModel {
    pub resource: String,
    pub authorization_servers: Vec<String>,
    pub scopes_supported: Vec<String>,
    pub bearer_methods_supported: Vec<String>,
}

impl From<OAuthProtectedResourceDto> for OAuthProtectedResourceViewModel {
    fn from(dto: OAuthProtectedResourceDto) -> Self {
        Self {
            resource: dto.resource,
            authorization_servers: vec![dto.authorization_server],
            scopes_supported: vec!["profile".to_string()],
            bearer_methods_supported: vec!["header".to_string()],
        }
    }
}
