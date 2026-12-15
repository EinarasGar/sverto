use rig::agent::AgentBuilder;
use rig::catalog::Catalog;
use rig::completion::Effort;
use rig::providers::anthropic::AnthropicConfig;
use rig::providers::gemini::extension::GeminiOptions;
use rig::providers::gemini::GeminiConfig;
use rig::providers::ollama::OllamaConfig;
use rig::providers::openai::OpenAIConfig;
use rig::providers::registry::{ConnectError, ConnectOptions};
use rig::providers::voyageai::VoyageAiConfig;
use rig::typesafeai::JevConfig;

use crate::config::{AiConfig, EmbeddingConfig, SystemOneConfig};
use crate::embedding::{EmbeddingModel, EMBEDDING_DIMS};
use crate::models::provider::{CompletionProvider, EmbeddingProvider, SystemOneProvider};

pub type CompletionModel = rig::DynModel<rig::operation::Completion>;
pub type SystemOneModel = rig::driver::Model<JevConfig>;

pub fn completion_model(config: &AiConfig) -> CompletionModel {
    try_completion_model(config)
        .expect("AiConfig::try_from_env checks that the completion model connects")
}

/// Whether `config` names a completion model that can be connected. Builds no network request.
pub fn check_completion_model(config: &AiConfig) -> anyhow::Result<()> {
    try_completion_model(config)
        .map(drop)
        .map_err(|error| anyhow::anyhow!("AI_PROVIDER/AI_MODEL cannot be used: {error}"))
}

fn try_completion_model(config: &AiConfig) -> Result<CompletionModel, ConnectError> {
    let base_url = config.base_url.as_deref();
    Ok(match &config.provider {
        CompletionProvider::Gemini => {
            let provider = GeminiConfig::new(config.api_key.as_str());
            let provider = match base_url {
                Some(url) => provider.with_base_url(url),
                None => provider,
            };
            provider.client().completion(&config.model).into()
        }
        CompletionProvider::Anthropic => {
            let provider = AnthropicConfig::new(config.api_key.as_str());
            let provider = match base_url {
                Some(url) => provider.with_base_url(url),
                None => provider,
            };
            provider.client().completion(&config.model).into()
        }
        CompletionProvider::Other(vendor) => {
            let mut options = ConnectOptions::new();
            if !config.api_key.is_empty() {
                options = options.api_key(config.api_key.as_str());
            } else if config.provider.is_keyless() {
                // A local server needs no key; give a placeholder so the catalog does not look
                // for one in the environment.
                options = options.api_key("none");
            }
            if let Some(url) = base_url {
                options = options.base_url(url);
            }
            let reference = format!("{vendor}/{}", config.model);
            Catalog::builtin().connect_with(reference.as_str(), options)?
        }
    })
}

pub fn system_one_model(config: &SystemOneConfig) -> SystemOneModel {
    match config.provider {
        SystemOneProvider::TypeSafe => JevConfig::new(config.api_key.as_str())
            .model(config.model.as_str())
            .client()
            .evaluation(),
    }
}

/// The embedding model, or `None` when semantic search is turned off (`AI_EMBEDDING_PROVIDER`
/// empty or `none`).
pub fn embedding_model(config: &AiConfig) -> Option<EmbeddingModel> {
    config.embedding.as_ref().map(build_embedding_model)
}

fn build_embedding_model(config: &EmbeddingConfig) -> EmbeddingModel {
    let base_url = config.base_url.as_deref();
    let key = config.api_key.as_str();
    match config.provider {
        EmbeddingProvider::Gemini => {
            let provider = GeminiConfig::new(key);
            let provider = match base_url {
                Some(url) => provider.with_base_url(url),
                None => provider,
            };
            provider
                .client()
                .embedding(&config.model, Some(EMBEDDING_DIMS))
                .erase()
        }
        EmbeddingProvider::OpenAi => match base_url {
            // Official OpenAI can shorten its vectors to the stored width.
            None => OpenAIConfig::new(key)
                .client()
                .embedding(&config.model, Some(EMBEDDING_DIMS))
                .erase(),
            // Other OpenAI-compatible servers may refuse `dimensions`; shorter vectors are
            // padded in `embed_query`.
            Some(url) => OpenAIConfig::new(key)
                .with_base_url(url)
                .client()
                .embedding(&config.model, None)
                .erase(),
        },
        EmbeddingProvider::Ollama => {
            let provider = OllamaConfig::new();
            let provider = match base_url {
                Some(url) => provider.with_base_url(url),
                None => provider,
            };
            provider.client().embedding(&config.model, None).erase()
        }
        EmbeddingProvider::VoyageAi => {
            let provider = VoyageAiConfig::new(key);
            let provider = match base_url {
                Some(url) => provider.with_base_url(url),
                None => provider,
            };
            provider.client().embedding(&config.model, None).erase()
        }
    }
}

/// Sets the reasoning effort, unless `AI_REASONING=off`.
pub fn reasoning(builder: AgentBuilder, config: &AiConfig, effort: Effort) -> AgentBuilder {
    if config.reasoning {
        builder.reasoning(effort)
    } else {
        builder
    }
}

pub fn with_reasoning(builder: AgentBuilder, config: &AiConfig, effort: Effort) -> AgentBuilder {
    let builder = reasoning(builder, config, effort);
    match config.provider {
        CompletionProvider::Gemini => {
            builder.provider_option(GeminiOptions::new().include_thoughts(true))
        }
        _ => builder,
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use rig::message::{AssistantContent, Message};
    use serde_json::{json, Value};

    use super::*;
    use crate::conversation::Conversation;
    use crate::models::agent::ModelAgent;
    use crate::models::chat::{ChatTurn, Persistence};
    use crate::test_support::{FakeModel, MemoryConversation, NoLimit, Reply, MODEL};
    use crate::tools::run_script::RunScriptTool;

    const CLAUDE: &str = "claude-sonnet-5-5";

    fn config(provider: CompletionProvider, model: &str) -> AiConfig {
        AiConfig {
            provider,
            api_key: "test-key".into(),
            model: model.into(),
            base_url: None,
            reasoning: true,
            embedding: Some(EmbeddingConfig {
                provider: EmbeddingProvider::Gemini,
                api_key: "test-key".into(),
                model: "gemini-embedding".into(),
                base_url: None,
            }),
        }
    }

    #[test]
    fn any_vendor_the_catalog_knows_connects_without_a_network_call() {
        let mut openai = config(CompletionProvider::Other("openai".into()), "gpt-5.5");
        assert!(check_completion_model(&openai).is_ok());
        openai.base_url = Some("http://127.0.0.1:1/v1".into());
        assert!(check_completion_model(&openai).is_ok());

        let mut local = config(CompletionProvider::Other("ollama".into()), "qwen3:4b");
        local.api_key = String::new();
        local.base_url = Some("http://ollama:11434/v1".into());
        assert!(check_completion_model(&local).is_ok());
    }

    #[test]
    fn an_unknown_vendor_is_refused() {
        let unknown = config(CompletionProvider::Other("no-such-vendor".into()), "m");
        assert!(check_completion_model(&unknown).is_err());
    }

    #[test]
    fn provider_names_parse() {
        assert_eq!(
            "gemini".parse::<CompletionProvider>().unwrap(),
            CompletionProvider::Gemini
        );
        assert_eq!(
            "openrouter".parse::<CompletionProvider>().unwrap(),
            CompletionProvider::Other("openrouter".into())
        );
        assert!("Bad Name".parse::<CompletionProvider>().is_err());
        assert_eq!(
            "ollama".parse::<EmbeddingProvider>().unwrap(),
            EmbeddingProvider::Ollama
        );
        assert!("cohere".parse::<EmbeddingProvider>().is_err());
    }

    #[test]
    fn every_embedding_provider_builds_and_none_turns_search_off() {
        for provider in [
            EmbeddingProvider::Gemini,
            EmbeddingProvider::OpenAi,
            EmbeddingProvider::Ollama,
            EmbeddingProvider::VoyageAi,
        ] {
            let mut with = config(CompletionProvider::Anthropic, CLAUDE);
            with.embedding.as_mut().unwrap().provider = provider;
            assert!(embedding_model(&with).is_some());
        }
        let mut without = config(CompletionProvider::Anthropic, CLAUDE);
        without.embedding = None;
        assert!(embedding_model(&without).is_none());
    }

    fn message(text: &str) -> ChatTurn {
        ChatTurn::Message {
            message: text.into(),
            file_ids: Vec::new(),
        }
    }

    #[tokio::test]
    async fn gemini_reasons_at_medium_effort_and_streams_its_thought_summaries() {
        let model = FakeModel::start(vec![Reply::Json(json!({
            "candidates": [{"content": {"role": "model", "parts": [{"text": "hi"}]}, "finishReason": "STOP"}],
            "usageMetadata": {"promptTokenCount": 1, "candidatesTokenCount": 1, "totalTokenCount": 2}
        }))])
        .await;
        let builder = AgentBuilder::new(model.gemini().completion(MODEL));
        let agent = with_reasoning(
            builder,
            &config(CompletionProvider::Gemini, MODEL),
            Effort::Medium,
        )
        .build();

        agent.prompt(Message::user("hello")).await.unwrap();

        assert_eq!(
            model.requests()[0]["generationConfig"]["thinkingConfig"],
            json!({"thinkingLevel": "medium", "includeThoughts": true})
        );
    }

    fn claude_reply(content: Value, stop_reason: &str) -> Reply {
        Reply::Json(json!({
            "id": "msg_1", "type": "message", "role": "assistant", "model": CLAUDE,
            "content": content, "stop_reason": stop_reason, "stop_sequence": null,
            "usage": {"input_tokens": 10, "output_tokens": 5}
        }))
    }

    fn claude_agent(model: &FakeModel) -> ModelAgent {
        let client = rig::providers::anthropic::AnthropicConfig::new("test-key")
            .with_base_url(&model.url)
            .client();
        let builder = AgentBuilder::new(client.completion(CLAUDE))
            .default_max_turns(5)
            .tool(RunScriptTool::new(rig::tool::ToolSet::default()));
        ModelAgent {
            agent: with_reasoning(
                builder,
                &config(CompletionProvider::Anthropic, CLAUDE),
                Effort::Medium,
            )
            .build(),
            model: CLAUDE.into(),
        }
    }

    fn thinking_blocks(request: &Value) -> Vec<Value> {
        request["messages"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|message| message["role"] == "assistant")
            .flat_map(|message| message["content"].as_array().cloned().unwrap_or_default())
            .filter(|block| block["type"] == "thinking")
            .collect()
    }

    #[tokio::test]
    async fn claude_gets_its_signed_thinking_back_from_the_saved_history() {
        let model = FakeModel::start(vec![
            claude_reply(
                json!([
                    {"type": "thinking", "thinking": "Add them.", "signature": "c2lnLTE="},
                    {"type": "tool_use", "id": "toolu_1", "name": "run_script", "input": {"script": "1 + 1"}}
                ]),
                "tool_use",
            ),
            claude_reply(json!([{"type": "text", "text": "It is 2."}]), "end_turn"),
            claude_reply(json!([{"type": "text", "text": "You're welcome."}]), "end_turn"),
        ])
        .await;
        let conversation = Arc::new(MemoryConversation::default());
        let wrapper = Conversation::new(conversation.clone(), Arc::new(NoLimit));

        wrapper
            .run(
                claude_agent(&model),
                message("what is 1 + 1"),
                Persistence::Persist,
            )
            .await
            .unwrap();
        wrapper
            .run(
                claude_agent(&model),
                message("thanks"),
                Persistence::Persist,
            )
            .await
            .unwrap();

        let requests = model.requests();
        assert!(requests[0]["max_tokens"].as_u64().is_some());
        assert_eq!(requests[0]["output_config"]["effort"], "medium");
        assert_eq!(
            thinking_blocks(&requests[2]),
            vec![json!({"type": "thinking", "thinking": "Add them.", "signature": "c2lnLTE="})]
        );
        let saved = crate::history::load(&*conversation).await.unwrap();
        assert!(saved.messages().iter().any(|message| matches!(&**message,
            Message::Assistant(reply) if reply.content.iter().any(|content| matches!(content, AssistantContent::Reasoning(_))))));
    }
}
