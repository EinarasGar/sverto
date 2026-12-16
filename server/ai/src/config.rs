use std::env;

use crate::models::provider::{CompletionProvider, EmbeddingProvider, SystemOneProvider};

/// AI settings, read from the environment (see the readme).
#[derive(Clone)]
pub struct AiConfig {
    pub provider: CompletionProvider,
    pub api_key: String,
    pub model: String,
    pub base_url: Option<String>,
    pub reasoning: bool,
    pub embedding: Option<EmbeddingConfig>,
}

#[derive(Clone)]
pub struct EmbeddingConfig {
    pub provider: EmbeddingProvider,
    pub api_key: String,
    pub model: String,
    pub base_url: Option<String>,
}

impl AiConfig {
    pub fn try_from_env() -> anyhow::Result<Self> {
        let provider: CompletionProvider = required("AI_PROVIDER")?.parse()?;
        let base_url = optional("AI_BASE_URL");
        let api_key = if provider.is_keyless() || base_url.is_some() {
            optional("AI_API_KEY").unwrap_or_default()
        } else {
            required("AI_API_KEY")?
        };
        let config = Self {
            provider,
            api_key,
            model: required("AI_MODEL")?,
            base_url,
            reasoning: flag("AI_REASONING", true)?,
            embedding: EmbeddingConfig::try_from_env()?,
        };
        // Fail here, where the caller treats AI as unavailable, rather than on first use.
        crate::provider::check_completion_model(&config)?;
        Ok(config)
    }
}

impl EmbeddingConfig {
    fn try_from_env() -> anyhow::Result<Option<Self>> {
        let provider = match optional("AI_EMBEDDING_PROVIDER").as_deref() {
            None | Some("none") => return Ok(None),
            Some(name) => name.parse::<EmbeddingProvider>()?,
        };
        let base_url = optional("AI_EMBEDDING_BASE_URL");
        let api_key = if provider.is_keyless() || base_url.is_some() {
            optional("AI_EMBEDDING_API_KEY").unwrap_or_default()
        } else {
            required("AI_EMBEDDING_API_KEY")?
        };
        Ok(Some(Self {
            provider,
            api_key,
            model: required("AI_EMBEDDING_MODEL")?,
            base_url,
        }))
    }
}

#[derive(Clone)]
pub struct SystemOneConfig {
    pub provider: SystemOneProvider,
    pub api_key: String,
    pub model: String,
}

impl SystemOneConfig {
    pub fn try_from_env() -> anyhow::Result<Self> {
        Ok(Self {
            provider: required("SYSTEM_ONE_PROVIDER")?.parse()?,
            api_key: required("SYSTEM_ONE_KEY")?,
            model: required("SYSTEM_ONE_MODEL")?,
        })
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ImportClassifier {
    Llm,
    SystemOne,
}

impl ImportClassifier {
    pub fn try_from_env() -> anyhow::Result<Self> {
        match required("IMPORT_CLASSIFIER")?.as_str() {
            "llm" => Ok(Self::Llm),
            "system_one" => Ok(Self::SystemOne),
            other => Err(anyhow::anyhow!(
                "IMPORT_CLASSIFIER must be llm or system_one, not {other}"
            )),
        }
    }
}

fn required(name: &str) -> anyhow::Result<String> {
    match env::var(name) {
        Ok(value) if !value.is_empty() => Ok(value),
        Ok(_) => Err(anyhow::anyhow!("{name} is empty")),
        Err(_) => Err(anyhow::anyhow!("{name} not set")),
    }
}

fn optional(name: &str) -> Option<String> {
    env::var(name)
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
}

fn flag(name: &str, default: bool) -> anyhow::Result<bool> {
    match optional(name).as_deref() {
        None => Ok(default),
        Some("on" | "true" | "1") => Ok(true),
        Some("off" | "false" | "0") => Ok(false),
        Some(other) => Err(anyhow::anyhow!("{name} must be on or off, not {other}")),
    }
}
