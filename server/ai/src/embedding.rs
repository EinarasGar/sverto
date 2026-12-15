use crate::config::AiConfig;
use crate::models::error::AiError;
use crate::provider::embedding_model;

pub const EMBEDDING_DIMS: usize = 1536;

pub type EmbeddingModel = rig::DynModel<rig::operation::Embedding>;

#[tracing::instrument(skip_all, level = "info", fields(text_len = text.len(), otel.kind = "client"))]
pub async fn embed_query(model: &EmbeddingModel, text: &str) -> Result<Vec<f64>, AiError> {
    let embedding = model.embed_text(text).await.map_err(AiError::from)?;
    fit_to_stored_width(embedding.vec)
}

/// The database stores vectors of `EMBEDDING_DIMS`. A shorter vector is padded with zeros, which
/// leaves cosine, inner-product and Euclidean distances between vectors of the same model
/// unchanged. A longer one cannot be stored.
fn fit_to_stored_width(mut vector: Vec<f64>) -> Result<Vec<f64>, AiError> {
    if vector.len() > EMBEDDING_DIMS {
        return Err(AiError::Fatal {
            detail: format!(
                "the embedding model returns {} dimensions; at most {EMBEDDING_DIMS} can be stored",
                vector.len()
            ),
        });
    }
    vector.resize(EMBEDDING_DIMS, 0.0);
    Ok(vector)
}

pub async fn embed_search_query(model: Option<&EmbeddingModel>, text: &str) -> Option<Vec<f64>> {
    match embed_query(model?, text).await {
        Ok(vector) => Some(vector),
        Err(error) => {
            tracing::warn!(
                error = %error,
                error.type = "query_embedding_failed",
                "query embedding failed, searching by text only"
            );
            None
        }
    }
}

#[tracing::instrument(skip_all, level = "info", fields(text_len = text.len(), otel.kind = "client"))]
/// `None` when semantic search is turned off.
pub async fn embed_text(config: &AiConfig, text: &str) -> Result<Option<Vec<f64>>, AiError> {
    match embedding_model(config) {
        Some(model) => embed_query(&model, text).await.map(Some),
        None => Ok(None),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shorter_vectors_are_padded_without_changing_their_distances() {
        let fitted = fit_to_stored_width(vec![0.6, 0.8]).unwrap();
        assert_eq!(fitted.len(), EMBEDDING_DIMS);
        assert_eq!(&fitted[..2], &[0.6, 0.8]);
        assert!(fitted[2..].iter().all(|value| *value == 0.0));
    }

    #[test]
    fn longer_vectors_are_refused() {
        assert!(fit_to_stored_width(vec![0.0; EMBEDDING_DIMS + 1]).is_err());
    }
}
