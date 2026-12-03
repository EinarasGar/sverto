use std::time::Duration;

use apalis::prelude::TaskBuilder;
use apalis_postgres::{queries::push_tasks, PgTask};
use serde::Serialize;
use sqlx::{PgConnection, PgPool};

// apalis-postgres 1.x defaults to 25; the jobs' retry policies were written against 5.
const DEFAULT_MAX_ATTEMPTS: usize = 5;

#[derive(Clone)]
pub struct JobQueueHandle {
    pool: PgPool,
}

impl JobQueueHandle {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    #[tracing::instrument(level = "debug", skip_all)]
    pub async fn push<T: Serialize>(&self, job: T) -> anyhow::Result<()> {
        self.push_all(None, vec![job]).await
    }

    #[tracing::instrument(level = "debug", skip_all, fields(key = key))]
    pub async fn push_once<T: Serialize>(&self, job: T, key: &str) -> anyhow::Result<()> {
        let task = task(&job)?.idempotency_key(key).build();
        match self.insert::<T>(None, vec![task]).await {
            Err(apalis_postgres::Error::Database(sqlx::Error::Database(error)))
                if error.is_unique_violation() =>
            {
                Ok(())
            }
            result => Ok(result?),
        }
    }

    #[tracing::instrument(level = "debug", skip_all, fields(max_attempts = max_attempts))]
    pub async fn push_with_max_attempts<T: Serialize>(
        &self,
        job: T,
        max_attempts: usize,
    ) -> anyhow::Result<()> {
        let task = task(&job)?.max_attempts(max_attempts).build();
        Ok(self.insert::<T>(None, vec![task]).await?)
    }

    #[tracing::instrument(level = "debug", skip_all, fields(count = jobs.len()))]
    pub(crate) async fn push_all<T: Serialize>(
        &self,
        transaction: Option<&mut PgConnection>,
        jobs: Vec<T>,
    ) -> anyhow::Result<()> {
        if jobs.is_empty() {
            return Ok(());
        }
        let tasks = jobs
            .iter()
            .map(|job| Ok(task(job)?.build()))
            .collect::<anyhow::Result<Vec<PgTask>>>()?;
        Ok(self.insert::<T>(transaction, tasks).await?)
    }

    // apalis-postgres ignores `RetryAfterError`'s delay and makes a failed job fetchable at once.
    // Moving `run_at` while the job is still held by `worker_id` keeps it waiting in the database.
    #[tracing::instrument(level = "debug", skip_all, fields(task_id = task_id))]
    pub async fn defer(
        &self,
        task_id: &str,
        worker_id: &str,
        delay: Duration,
    ) -> anyhow::Result<()> {
        sqlx::query(
            "UPDATE apalis.jobs SET run_at = now() + make_interval(secs => $3) \
             WHERE id = $1 AND lock_by = $2",
        )
        .bind(task_id)
        .bind(worker_id)
        .bind(delay.as_secs_f64())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn insert<T>(
        &self,
        transaction: Option<&mut PgConnection>,
        tasks: Vec<PgTask>,
    ) -> Result<(), apalis_postgres::Error> {
        let queue = std::any::type_name::<T>();
        match transaction {
            Some(connection) => push_tasks(connection, queue, tasks).await,
            None => push_tasks(&mut *self.pool.acquire().await?, queue, tasks).await,
        }
    }
}

fn task<T: Serialize>(job: &T) -> anyhow::Result<TaskBuilder<Vec<u8>>> {
    Ok(TaskBuilder::new(serde_json::to_vec(job)?).max_attempts(DEFAULT_MAX_ATTEMPTS))
}
