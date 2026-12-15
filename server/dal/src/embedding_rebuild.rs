//! Keeps stored embeddings consistent with the configured embedding model.
//!
//! Vectors from different models cannot be compared, so when the model changes every stored vector
//! must be recomputed. This module records which model produced the stored vectors and keeps a
//! resumable work list of the rows to recompute, in the tables of
//! the `add_embedding_rebuild` migration.
//!
//! The work list holds the rows that had a vector, plus the built-in categories (shipped with
//! vectors from Sverto's default Gemini model). Rows owned by users who have AI features turned off
//! are cleared but not recomputed, so their text is never sent to a provider without consent.

use pgvector::Vector;
pub use sqlx::PgPool;
use uuid::Uuid;

/// The model the shipped vectors of the built-in categories come from.
pub const SHIPPED_MODEL: &str = "gemini/gemini-embedding-2-preview";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RebuildKind {
    Category,
    Asset,
    Group,
    Transaction,
}

impl RebuildKind {
    pub const ALL: [RebuildKind; 4] = [
        RebuildKind::Category,
        RebuildKind::Asset,
        RebuildKind::Group,
        RebuildKind::Transaction,
    ];

    fn name(self) -> &'static str {
        match self {
            RebuildKind::Category => "category",
            RebuildKind::Asset => "asset",
            RebuildKind::Group => "group",
            RebuildKind::Transaction => "transaction",
        }
    }
}

/// One row to recompute: its key and the text Sverto embeds for it (`None` if the row is gone).
#[derive(Debug, Clone)]
pub struct RebuildItem {
    pub int_id: Option<i32>,
    pub uuid_id: Option<Uuid>,
    pub text: Option<String>,
}

#[derive(Debug, PartialEq, Eq)]
pub enum RebuildStart {
    /// The stored vectors already come from this model.
    UpToDate,
    /// The work list is ready (new, or left over from an interrupted run).
    Pending { items: i64 },
}

/// Statements that fill the work list and clear the old vectors, in order.
const START_REBUILD: [&str; 9] = [
    "DELETE FROM embedding_rebuild_queue",
    "INSERT INTO embedding_rebuild_queue (kind, int_id)
     SELECT 'category', c.id FROM transaction_categories c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.user_id IS NULL OR (c.embedding IS NOT NULL AND u.ai_features_enabled)",
    "INSERT INTO embedding_rebuild_queue (kind, int_id)
     SELECT 'asset', a.id FROM assets a
     LEFT JOIN users u ON u.id = a.user_id
     WHERE a.embedding IS NOT NULL AND (a.user_id IS NULL OR u.ai_features_enabled)",
    "INSERT INTO embedding_rebuild_queue (kind, uuid_id)
     SELECT 'group', g.id FROM transaction_group g
     WHERE g.description_embedding IS NOT NULL
       AND EXISTS (SELECT 1 FROM transaction t JOIN users u ON u.id = t.user_id
                   WHERE t.group_id = g.id AND u.ai_features_enabled)",
    "INSERT INTO embedding_rebuild_queue (kind, uuid_id)
     SELECT 'transaction', d.transaction_id FROM transaction_descriptions d
     JOIN transaction t ON t.id = d.transaction_id
     JOIN users u ON u.id = t.user_id
     WHERE d.embedding IS NOT NULL AND u.ai_features_enabled",
    "UPDATE transaction_categories SET embedding = NULL WHERE embedding IS NOT NULL",
    "UPDATE assets SET embedding = NULL WHERE embedding IS NOT NULL",
    "UPDATE transaction_group SET description_embedding = NULL WHERE description_embedding IS NOT NULL",
    "UPDATE transaction_descriptions SET embedding = NULL WHERE embedding IS NOT NULL",
];

/// Compares `model` with the model of the stored vectors. On a change, fills the work list and
/// clears every stored vector, in one transaction.
pub async fn start(pool: &PgPool, model: &str) -> anyhow::Result<RebuildStart> {
    let mut tx = pool.begin().await?;
    // One rebuild at a time, even with several workers.
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext('embedding_rebuild_queue'))")
        .execute(&mut *tx)
        .await?;
    let state: Option<(String, bool)> =
        sqlx::query_as("SELECT model, complete FROM embedding_model_state WHERE id")
            .fetch_optional(&mut *tx)
            .await?;
    let (stored_model, complete) = state.unwrap_or_else(|| (SHIPPED_MODEL.to_string(), true));

    if stored_model == model {
        tx.commit().await?;
        if complete {
            return Ok(RebuildStart::UpToDate);
        }
        return Ok(RebuildStart::Pending {
            items: remaining(pool).await?,
        });
    }

    for statement in START_REBUILD {
        sqlx::query(statement).execute(&mut *tx).await?;
    }
    sqlx::query(
        "INSERT INTO embedding_model_state (id, model, complete) VALUES (TRUE, $1, FALSE)
         ON CONFLICT (id) DO UPDATE SET model = $1, complete = FALSE, updated_at = now()",
    )
    .bind(model)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;

    Ok(RebuildStart::Pending {
        items: remaining(pool).await?,
    })
}

/// The next rows of `kind` after `after`, with the text to embed for each.
pub async fn next_batch(
    pool: &PgPool,
    kind: RebuildKind,
    after_int: i32,
    after_uuid: Uuid,
    limit: i64,
) -> anyhow::Result<Vec<RebuildItem>> {
    let items = match kind {
        RebuildKind::Category => {
            let rows: Vec<(i32, Option<String>)> = sqlx::query_as(
                "SELECT w.int_id, 'Category: ' || c.category || ' | Type: ' || t.category_type_name
                 FROM embedding_rebuild_queue w
                 LEFT JOIN transaction_categories c ON c.id = w.int_id
                 LEFT JOIN transaction_category_type t ON t.id = c.category_type
                 WHERE w.kind = 'category' AND w.int_id > $1 ORDER BY w.int_id LIMIT $2",
            )
            .bind(after_int)
            .bind(limit)
            .fetch_all(pool)
            .await?;
            rows.into_iter().map(int_item).collect()
        }
        RebuildKind::Asset => {
            let rows: Vec<(i32, Option<String>)> = sqlx::query_as(
                "SELECT w.int_id, 'Asset: ' || a.asset_name || ' | Ticker: ' || a.ticker
                 FROM embedding_rebuild_queue w
                 LEFT JOIN assets a ON a.id = w.int_id
                 WHERE w.kind = 'asset' AND w.int_id > $1 ORDER BY w.int_id LIMIT $2",
            )
            .bind(after_int)
            .bind(limit)
            .fetch_all(pool)
            .await?;
            rows.into_iter().map(int_item).collect()
        }
        RebuildKind::Group => {
            let rows: Vec<(Uuid, Option<String>)> = sqlx::query_as(
                "SELECT w.uuid_id, g.description
                 FROM embedding_rebuild_queue w
                 LEFT JOIN transaction_group g ON g.id = w.uuid_id
                 WHERE w.kind = 'group' AND w.uuid_id > $1 ORDER BY w.uuid_id LIMIT $2",
            )
            .bind(after_uuid)
            .bind(limit)
            .fetch_all(pool)
            .await?;
            rows.into_iter().map(uuid_item).collect()
        }
        RebuildKind::Transaction => {
            let rows: Vec<(Uuid, Option<String>)> = sqlx::query_as(
                "SELECT w.uuid_id, d.description
                 FROM embedding_rebuild_queue w
                 LEFT JOIN transaction_descriptions d ON d.transaction_id = w.uuid_id
                 WHERE w.kind = 'transaction' AND w.uuid_id > $1 ORDER BY w.uuid_id LIMIT $2",
            )
            .bind(after_uuid)
            .bind(limit)
            .fetch_all(pool)
            .await?;
            rows.into_iter().map(uuid_item).collect()
        }
    };
    Ok(items)
}

fn int_item((id, text): (i32, Option<String>)) -> RebuildItem {
    RebuildItem {
        int_id: Some(id),
        uuid_id: None,
        text,
    }
}

fn uuid_item((id, text): (Uuid, Option<String>)) -> RebuildItem {
    RebuildItem {
        int_id: None,
        uuid_id: Some(id),
        text,
    }
}

/// Stores the recomputed vector (or none, for a row that is gone or has no text) and takes the row
/// off the work list.
pub async fn finish_item(
    pool: &PgPool,
    kind: RebuildKind,
    item: &RebuildItem,
    vector: Option<Vec<f32>>,
) -> anyhow::Result<()> {
    let mut tx = pool.begin().await?;
    if let Some(vector) = vector {
        let vector = Vector::from(vector);
        let query = match kind {
            RebuildKind::Category => {
                sqlx::query("UPDATE transaction_categories SET embedding = $1 WHERE id = $2")
                    .bind(vector)
                    .bind(item.int_id)
            }
            RebuildKind::Asset => sqlx::query("UPDATE assets SET embedding = $1 WHERE id = $2")
                .bind(vector)
                .bind(item.int_id),
            RebuildKind::Group => {
                sqlx::query("UPDATE transaction_group SET description_embedding = $1 WHERE id = $2")
                    .bind(vector)
                    .bind(item.uuid_id)
            }
            RebuildKind::Transaction => sqlx::query(
                "UPDATE transaction_descriptions SET embedding = $1 WHERE transaction_id = $2",
            )
            .bind(vector)
            .bind(item.uuid_id),
        };
        query.execute(&mut *tx).await?;
    }
    sqlx::query(
        "DELETE FROM embedding_rebuild_queue WHERE kind = $1
         AND int_id IS NOT DISTINCT FROM $2 AND uuid_id IS NOT DISTINCT FROM $3",
    )
    .bind(kind.name())
    .bind(item.int_id)
    .bind(item.uuid_id)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(())
}

pub async fn remaining(pool: &PgPool) -> anyhow::Result<i64> {
    let (count,): (i64,) = sqlx::query_as("SELECT count(*) FROM embedding_rebuild_queue")
        .fetch_one(pool)
        .await?;
    Ok(count)
}

/// Marks the rebuild done when the work list is empty. Returns whether it was.
pub async fn complete_if_done(pool: &PgPool) -> anyhow::Result<bool> {
    if remaining(pool).await? > 0 {
        return Ok(false);
    }
    sqlx::query("UPDATE embedding_model_state SET complete = TRUE, updated_at = now() WHERE id")
        .execute(pool)
        .await?;
    Ok(true)
}
