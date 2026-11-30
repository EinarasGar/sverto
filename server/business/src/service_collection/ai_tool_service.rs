use std::sync::Arc;

use ai::config::AiConfig;
use ai::toolbox::Toolbox;
use uuid::Uuid;

use crate::dtos::ai_tool_dto::{AiToolDto, AiToolResultDto};
use crate::providers::user_action_provider::UserActionProvider;
use crate::providers::user_data_provider::UserDataProvider;
use crate::service_collection::ai_action_service::AiActionService;
use crate::service_collection::ai_data_service::AiDataService;
use crate::service_collection::user_service::UsersService;

pub struct AiToolService {
    services: super::Services,
    user_service: UsersService,
}

impl AiToolService {
    pub fn new(providers: &super::ServiceProviders) -> Self {
        Self {
            services: providers.services.clone(),
            user_service: UsersService::new(providers),
        }
    }

    pub fn instructions() -> &'static str {
        ai::toolbox::INSTRUCTIONS
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id))]
    pub fn list_tools(&self, user_id: Uuid) -> Vec<AiToolDto> {
        self.toolbox(user_id, None)
            .specs()
            .into_iter()
            .map(AiToolDto::from)
            .collect()
    }

    #[tracing::instrument(level = "debug", skip_all, fields(user_id = %user_id, tool = name))]
    pub async fn call_tool(
        &self,
        user_id: Uuid,
        name: &str,
        args: String,
    ) -> anyhow::Result<AiToolResultDto> {
        let embedding_config = if self.user_service.is_ai_features_enabled(user_id).await? {
            AiConfig::try_from_env().ok()
        } else {
            None
        };
        let toolbox = self.toolbox(user_id, embedding_config.as_ref());
        Ok(match toolbox.call(name, args).await {
            Ok(text) => AiToolResultDto {
                text,
                is_error: false,
            },
            Err(error) => AiToolResultDto {
                text: error.0,
                is_error: true,
            },
        })
    }

    fn toolbox(&self, user_id: Uuid, embedding_config: Option<&AiConfig>) -> Toolbox {
        let providers = self.services.create_providers();
        let data = Arc::new(UserDataProvider::new(
            AiDataService::new(&providers),
            user_id,
        ));
        let actions = Arc::new(UserActionProvider::new(
            AiActionService::new(&providers),
            user_id,
        ));
        Toolbox::new(embedding_config, data, actions)
    }
}
