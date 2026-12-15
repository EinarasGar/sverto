use std::sync::Arc;

use anyhow::Result;
use uuid::Uuid;

use crate::models::chat::Base64Attachment;
use crate::models::error::AiError;
use crate::models::history::HistoryWrite;

pub trait ConversationProvider: Send + Sync + 'static {
    fn read_history(&self) -> impl std::future::Future<Output = Result<Vec<u8>>> + Send;

    fn append_history(
        &self,
        expected_len: u64,
        bytes: &[u8],
    ) -> impl std::future::Future<Output = Result<HistoryWrite>> + Send;

    fn fetch_attachments(
        &self,
        file_ids: &[Uuid],
    ) -> impl std::future::Future<Output = Result<Vec<Base64Attachment>>> + Send;

    /// Persist the failed-turn marker on the conversation. Replaces any
    /// previous marker.
    fn record_turn_error(
        &self,
        error: &AiError,
    ) -> impl std::future::Future<Output = Result<()>> + Send;

    /// Clear the failed-turn marker.
    fn clear_turn_error(&self) -> impl std::future::Future<Output = Result<()>> + Send;
}

pub trait ConversationSource: Send + Sync {
    type Conversation: ConversationProvider;

    fn open(
        &self,
    ) -> impl std::future::Future<Output = Result<Option<Arc<Self::Conversation>>>> + Send;
}

pub(crate) struct NoHistory;

impl ConversationProvider for NoHistory {
    async fn read_history(&self) -> Result<Vec<u8>> {
        Ok(Vec::new())
    }

    async fn append_history(&self, _expected_len: u64, _bytes: &[u8]) -> Result<HistoryWrite> {
        anyhow::bail!("this run keeps no history")
    }

    async fn fetch_attachments(&self, _file_ids: &[Uuid]) -> Result<Vec<Base64Attachment>> {
        anyhow::bail!("this run has no files")
    }

    async fn record_turn_error(&self, _error: &AiError) -> Result<()> {
        Ok(())
    }

    async fn clear_turn_error(&self) -> Result<()> {
        Ok(())
    }
}
