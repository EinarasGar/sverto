use std::str::FromStr;

/// The provider of the completion model. `Gemini` and `Anthropic` keep their own tuned paths;
/// any other vendor the rig catalog knows (`openai`, `mistral`, `openrouter`, `ollama`, ...) is
/// reached through the catalog as `Other(vendor)`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum CompletionProvider {
    Gemini,
    Anthropic,
    Other(String),
}

impl CompletionProvider {
    /// Providers that are commonly run locally and need no API key.
    pub fn is_keyless(&self) -> bool {
        matches!(self, Self::Other(vendor) if vendor == "ollama" || vendor == "llamacpp")
    }
}

impl FromStr for CompletionProvider {
    type Err = anyhow::Error;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s {
            "gemini" => Ok(Self::Gemini),
            "anthropic" => Ok(Self::Anthropic),
            other
                if !other.is_empty()
                    && other
                        .chars()
                        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-') =>
            {
                Ok(Self::Other(other.to_string()))
            }
            _ => Err(anyhow::anyhow!("Unknown AI provider: {s}")),
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EmbeddingProvider {
    Gemini,
    /// OpenAI, or any OpenAI-compatible embeddings API when a base URL is given.
    OpenAi,
    Ollama,
    VoyageAi,
}

impl EmbeddingProvider {
    pub fn is_keyless(&self) -> bool {
        matches!(self, Self::Ollama)
    }

    pub fn name(&self) -> &'static str {
        match self {
            Self::Gemini => "gemini",
            Self::OpenAi => "openai",
            Self::Ollama => "ollama",
            Self::VoyageAi => "voyageai",
        }
    }
}

impl FromStr for EmbeddingProvider {
    type Err = anyhow::Error;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s {
            "gemini" => Ok(Self::Gemini),
            "openai" => Ok(Self::OpenAi),
            "ollama" => Ok(Self::Ollama),
            "voyageai" => Ok(Self::VoyageAi),
            _ => Err(anyhow::anyhow!("Unknown AI embedding provider: {s}")),
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SystemOneProvider {
    TypeSafe,
}

impl FromStr for SystemOneProvider {
    type Err = anyhow::Error;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s {
            "typesafe" => Ok(Self::TypeSafe),
            _ => Err(anyhow::anyhow!("Unknown System One provider: {s}")),
        }
    }
}
