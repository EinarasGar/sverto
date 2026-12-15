use std::collections::{HashMap, HashSet};
use std::str::FromStr;
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::types::Type;
use rusqlite::{params, Connection, OptionalExtension, Row};
use rust_decimal::Decimal;
use shared::errors::ApiErrorResponse;
use shared::view_models::connectors::notifications::{
    CreateNotificationCapturesRequestViewModel, CreateNotificationCapturesResponseViewModel,
    NotificationCaptureOutcome as OutcomeViewModel, NotificationCaptureViewModel,
    NotificationContentViewModel, NotificationSettingsViewModel,
    NotificationWriteMode as WriteModeViewModel, UpdateNotificationSettingsRequestViewModel,
};
use shared::view_models::transactions::value_types::NonZeroAmount;
use uuid::Uuid;

use super::connectors;
use super::infra::SharedInfra;
use super::transactions::evict_transaction_caches;
use crate::error::{server_error, ApiError};
use crate::models::{
    NotificationCapture, NotificationCaptureInput, NotificationCaptureOutcome,
    NotificationCaptureSettings, NotificationCaptureState, NotificationReadingMode,
    NotificationUploadResult, NotificationWriteMode, OnDeviceNotificationReading,
    WatchedNotificationApp,
};

const KEEP_FOR_SECS: i64 = 30 * 24 * 60 * 60;
const MAX_RECENT: usize = 20;
// One AI read answers a whole request, and its output budget fits about this many notifications
// with room to spare.
const MAX_ITEMS_PER_UPLOAD: usize = 25;
const NOTIFICATIONS_PROVIDER_KIND: &str = "notifications";
const GROUP_SEPARATORS: [char; 6] = ['.', ',', '\'', ' ', '\u{a0}', '\u{202f}'];
const CAPTURE_COLUMNS: &str = "id, app_id, app_name, posted_at, title, text, state, outcome, \
     transaction_id, account_id, amount, currency, description";

struct Sendable {
    item: NotificationCaptureViewModel,
    title: Option<String>,
    text: Option<String>,
}

fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs() as i64
}

#[track_caller]
pub fn logged<T>(result: rusqlite::Result<T>, fallback: T) -> T {
    let caller = std::panic::Location::caller();
    result.unwrap_or_else(|e| {
        tracing::error!("NotificationCaptures: local storage failed at {caller}: {e}");
        fallback
    })
}

fn open(db_path: &str) -> rusqlite::Result<Connection> {
    let conn = Connection::open(db_path)?;
    // The listener, the upload worker and the app write from separate connections.
    conn.busy_timeout(std::time::Duration::from_secs(5))?;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS notification_captures (
            id             TEXT PRIMARY KEY,
            app_id         TEXT NOT NULL,
            app_name       TEXT NOT NULL,
            source_key     TEXT NOT NULL,
            key_active     INTEGER NOT NULL,
            posted_at      INTEGER NOT NULL,
            title          TEXT,
            text           TEXT,
            state          TEXT NOT NULL,
            outcome        TEXT,
            transaction_id TEXT,
            account_id     TEXT,
            amount         TEXT,
            currency       TEXT,
            description    TEXT,
            category_id    INTEGER
        );
        CREATE TABLE IF NOT EXISTS notification_capture_settings (
            id            INTEGER PRIMARY KEY CHECK (id = 1),
            enabled       INTEGER NOT NULL,
            reading_mode  TEXT NOT NULL,
            owner_user_id TEXT,
            reading_since INTEGER
        );
        CREATE TABLE IF NOT EXISTS notification_watched_apps (
            app_id   TEXT PRIMARY KEY,
            app_name TEXT NOT NULL,
            added_at INTEGER NOT NULL
        );",
    )?;
    let has_reading_since: bool = conn.query_row(
        "SELECT COUNT(*) > 0 FROM pragma_table_info('notification_capture_settings')
         WHERE name = 'reading_since'",
        [],
        |row| row.get(0),
    )?;
    if !has_reading_since {
        conn.execute(
            "ALTER TABLE notification_capture_settings ADD COLUMN reading_since INTEGER",
            [],
        )?;
    }
    Ok(conn)
}

fn unknown(column: usize, value: &str) -> rusqlite::Error {
    rusqlite::Error::FromSqlConversionFailure(
        column,
        Type::Text,
        format!("unknown value {value:?}").into(),
    )
}

fn state_name(state: NotificationCaptureState) -> &'static str {
    match state {
        NotificationCaptureState::Unread => "unread",
        NotificationCaptureState::Read => "read",
        NotificationCaptureState::Done => "done",
    }
}

fn state_of(row: &Row, column: usize) -> rusqlite::Result<NotificationCaptureState> {
    let name: String = row.get(column)?;
    Ok(match name.as_str() {
        "unread" => NotificationCaptureState::Unread,
        "read" => NotificationCaptureState::Read,
        "done" => NotificationCaptureState::Done,
        _ => return Err(unknown(column, &name)),
    })
}

fn outcome_name(outcome: NotificationCaptureOutcome) -> &'static str {
    match outcome {
        NotificationCaptureOutcome::Created => "created",
        NotificationCaptureOutcome::Attached => "attached",
        NotificationCaptureOutcome::Held => "held",
        NotificationCaptureOutcome::AwaitingApproval => "awaiting_approval",
        NotificationCaptureOutcome::AlreadySeen => "already_seen",
        NotificationCaptureOutcome::Ignored => "ignored",
        NotificationCaptureOutcome::Unrouted => "unrouted",
        NotificationCaptureOutcome::Rejected => "rejected",
    }
}

fn outcome_of(row: &Row, column: usize) -> rusqlite::Result<Option<NotificationCaptureOutcome>> {
    let Some(name) = row.get::<_, Option<String>>(column)? else {
        return Ok(None);
    };
    Ok(Some(match name.as_str() {
        "created" => NotificationCaptureOutcome::Created,
        "attached" => NotificationCaptureOutcome::Attached,
        "held" => NotificationCaptureOutcome::Held,
        "awaiting_approval" => NotificationCaptureOutcome::AwaitingApproval,
        "already_seen" => NotificationCaptureOutcome::AlreadySeen,
        "ignored" => NotificationCaptureOutcome::Ignored,
        "unrouted" => NotificationCaptureOutcome::Unrouted,
        "rejected" => NotificationCaptureOutcome::Rejected,
        _ => return Err(unknown(column, &name)),
    }))
}

fn outcome_from(outcome: OutcomeViewModel) -> NotificationCaptureOutcome {
    match outcome {
        OutcomeViewModel::Created => NotificationCaptureOutcome::Created,
        OutcomeViewModel::Attached => NotificationCaptureOutcome::Attached,
        OutcomeViewModel::Held => NotificationCaptureOutcome::Held,
        OutcomeViewModel::AwaitingApproval => NotificationCaptureOutcome::AwaitingApproval,
        OutcomeViewModel::AlreadySeen => NotificationCaptureOutcome::AlreadySeen,
        OutcomeViewModel::Ignored => NotificationCaptureOutcome::Ignored,
        OutcomeViewModel::Unrouted => NotificationCaptureOutcome::Unrouted,
    }
}

fn mode_name(mode: NotificationReadingMode) -> &'static str {
    match mode {
        NotificationReadingMode::Off => "off",
        NotificationReadingMode::Server => "server",
        NotificationReadingMode::OnDevice => "on_device",
    }
}

fn mode_of(row: &Row, column: usize) -> rusqlite::Result<NotificationReadingMode> {
    let name: String = row.get(column)?;
    Ok(match name.as_str() {
        "off" => NotificationReadingMode::Off,
        "server" => NotificationReadingMode::Server,
        "on_device" => NotificationReadingMode::OnDevice,
        _ => return Err(unknown(column, &name)),
    })
}

fn capture_from(row: &Row) -> rusqlite::Result<NotificationCapture> {
    Ok(NotificationCapture {
        id: row.get(0)?,
        app_id: row.get(1)?,
        app_name: row.get(2)?,
        posted_at: row.get(3)?,
        title: row.get(4)?,
        text: row.get(5)?,
        state: state_of(row, 6)?,
        outcome: outcome_of(row, 7)?,
        transaction_id: row.get(8)?,
        account_id: row.get(9)?,
        amount: row
            .get::<_, Option<String>>(10)?
            .and_then(|amount| amount.parse().ok()),
        currency: row.get(11)?,
        description: row.get(12)?,
    })
}

fn captures(db_path: &str, filter: &str) -> rusqlite::Result<Vec<NotificationCapture>> {
    let conn = open(db_path)?;
    let mut stmt = conn.prepare(&format!(
        "SELECT {CAPTURE_COLUMNS} FROM notification_captures {filter}"
    ))?;
    let rows = stmt.query_map([], capture_from)?;
    rows.collect()
}

fn prune_settled(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute(
        "DELETE FROM notification_captures
         WHERE posted_at < ?1 AND state = 'done' AND outcome != 'unrouted'",
        [now_secs() - KEEP_FOR_SECS],
    )?;
    Ok(())
}

pub fn prune(db_path: &str) -> rusqlite::Result<()> {
    prune_settled(&open(db_path)?)
}

/// While a notification is still shown, a later post under its key is an update of the same
/// payment and keeps the first id. Changed text makes an unsettled or ignored capture unread again.
pub fn capture(db_path: &str, input: NotificationCaptureInput) -> rusqlite::Result<bool> {
    let conn = open(db_path)?;
    let reading_since: Option<i64> = conn
        .query_row(
            "SELECT reading_since FROM notification_capture_settings WHERE id = 1",
            [],
            |row| row.get(0),
        )
        .optional()?
        .flatten();
    if reading_since.is_some_and(|since| input.posted_at < since) {
        return Ok(false);
    }
    prune_settled(&conn)?;
    let known = conn
        .query_row(
            "SELECT id, state, outcome, title, text FROM notification_captures
             WHERE id = ?1 OR (source_key = ?2 AND key_active = 1)
             ORDER BY posted_at LIMIT 1",
            params![input.id, input.key],
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    state_of(row, 1)?,
                    outcome_of(row, 2)?,
                    row.get::<_, Option<String>>(3)?,
                    row.get::<_, Option<String>>(4)?,
                ))
            },
        )
        .optional()?;
    let Some((id, state, outcome, title, text)) = known else {
        conn.execute(
            "INSERT INTO notification_captures
             (id, app_id, app_name, source_key, key_active, posted_at, title, text, state)
             VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, ?7, 'unread')",
            params![
                input.id,
                input.app_id,
                input.app_name,
                input.key,
                input.posted_at,
                input.title,
                input.text
            ],
        )?;
        return Ok(true);
    };
    let changed = match state {
        // Settled rows no longer hold their text, so any later post of the key counts as a change.
        NotificationCaptureState::Done => {
            outcome == Some(NotificationCaptureOutcome::Ignored) && id != input.id
        }
        NotificationCaptureState::Unread | NotificationCaptureState::Read => {
            title.as_deref() != Some(input.title.as_str())
                || text.as_deref() != Some(input.text.as_str())
        }
    };
    if changed {
        conn.execute(
            "UPDATE notification_captures
             SET state = 'unread', outcome = NULL, transaction_id = NULL, account_id = NULL,
                 amount = NULL, currency = NULL, description = NULL, category_id = NULL,
                 title = ?2, text = ?3, key_active = 1
             WHERE id = ?1",
            params![id, input.title, input.text],
        )?;
    }
    Ok(changed)
}

pub fn notification_removed(db_path: &str, key: &str) -> rusqlite::Result<()> {
    open(db_path)?.execute(
        "UPDATE notification_captures SET key_active = 0 WHERE source_key = ?1",
        [key],
    )?;
    Ok(())
}

pub fn retain_active_keys(db_path: &str, keys: Vec<String>) -> rusqlite::Result<()> {
    let conn = open(db_path)?;
    let active: Vec<String> = conn
        .prepare("SELECT DISTINCT source_key FROM notification_captures WHERE key_active = 1")?
        .query_map([], |row| row.get(0))?
        .collect::<rusqlite::Result<_>>()?;
    let shown: HashSet<String> = keys.into_iter().collect();
    for key in active.iter().filter(|key| !shown.contains(*key)) {
        conn.execute(
            "UPDATE notification_captures SET key_active = 0 WHERE source_key = ?1",
            [key],
        )?;
    }
    Ok(())
}

pub fn pending(db_path: &str) -> rusqlite::Result<Vec<NotificationCapture>> {
    captures(db_path, "WHERE state != 'done' ORDER BY posted_at")
}

pub fn recent(db_path: &str) -> rusqlite::Result<Vec<NotificationCapture>> {
    captures(
        db_path,
        &format!("WHERE outcome IS NOT 'unrouted' ORDER BY posted_at DESC LIMIT {MAX_RECENT}"),
    )
}

pub fn unrouted(db_path: &str) -> rusqlite::Result<Vec<NotificationCapture>> {
    captures(
        db_path,
        "WHERE outcome = 'unrouted' ORDER BY posted_at DESC",
    )
}

// Every result is applied only to the text it was read from: an update that arrived meanwhile
// wins and is read again.
fn settle(
    conn: &Connection,
    id: &str,
    title: &Option<String>,
    text: &Option<String>,
    outcome: NotificationCaptureOutcome,
) -> rusqlite::Result<()> {
    conn.execute(
        "UPDATE notification_captures
         SET state = 'done', outcome = ?2, title = NULL, text = NULL
         WHERE id = ?1 AND title IS ?3 AND text IS ?4",
        params![id, outcome_name(outcome), title, text],
    )?;
    Ok(())
}

pub fn record_on_device_reading(
    db_path: &str,
    capture: &NotificationCapture,
    reading: OnDeviceNotificationReading,
) -> rusqlite::Result<()> {
    let conn = open(db_path)?;
    let (id, title, text) = (&capture.id, &capture.title, &capture.text);
    let OnDeviceNotificationReading::Payment {
        account_id,
        amount,
        currency,
        description,
        category_id,
    } = reading
    else {
        return settle(&conn, id, title, text, NotificationCaptureOutcome::Ignored);
    };
    let shown = format!(
        "{}\n{}",
        title.as_deref().unwrap_or_default(),
        text.as_deref().unwrap_or_default()
    );
    let currency = currency.trim().to_uppercase();
    let amount = Decimal::from_str(amount.trim())
        .ok()
        .filter(|amount| !amount.is_zero())
        .filter(|amount| shows_amount(&shown, *amount));
    let (Some(amount), false) = (amount, currency.is_empty()) else {
        return settle(&conn, id, title, text, NotificationCaptureOutcome::Ignored);
    };
    let (state, outcome) = match account_id {
        Some(_) => (NotificationCaptureState::Read, None),
        None => (
            NotificationCaptureState::Done,
            Some(NotificationCaptureOutcome::Unrouted),
        ),
    };
    conn.execute(
        "UPDATE notification_captures
         SET state = ?2, outcome = ?3, account_id = ?4, amount = ?5, currency = ?6, description = ?7,
             category_id = ?10,
             title = CASE WHEN ?2 = 'done' THEN NULL ELSE title END,
             text = CASE WHEN ?2 = 'done' THEN NULL ELSE text END
         WHERE id = ?1 AND state = 'unread' AND title IS ?8 AND text IS ?9",
        params![
            id,
            state_name(state),
            outcome.map(outcome_name),
            account_id,
            amount.to_string(),
            currency,
            description.trim(),
            title,
            text,
            category_id
        ],
    )?;
    Ok(())
}

pub fn assign_account(db_path: &str, id: &str, account_id: &str) -> rusqlite::Result<bool> {
    Ok(open(db_path)?.execute(
        "UPDATE notification_captures
         SET account_id = ?2, state = 'read', outcome = NULL, transaction_id = NULL
         WHERE id = ?1 AND outcome = 'unrouted' AND amount IS NOT NULL AND currency IS NOT NULL",
        params![id, account_id],
    )? > 0)
}

pub fn settings(db_path: &str) -> rusqlite::Result<NotificationCaptureSettings> {
    let conn = open(db_path)?;
    let (enabled, reading_mode) = conn
        .query_row(
            "SELECT enabled, reading_mode FROM notification_capture_settings WHERE id = 1",
            [],
            |row| Ok((row.get::<_, bool>(0)?, mode_of(row, 1)?)),
        )
        .optional()?
        .unwrap_or((false, NotificationReadingMode::Server));
    let watched_apps = conn
        .prepare(
            "SELECT app_id, app_name, added_at FROM notification_watched_apps ORDER BY app_name",
        )?
        .query_map([], |row| {
            Ok(WatchedNotificationApp {
                app_id: row.get(0)?,
                app_name: row.get(1)?,
                added_at: row.get(2)?,
            })
        })?
        .collect::<rusqlite::Result<_>>()?;
    Ok(NotificationCaptureSettings {
        enabled,
        reading_mode,
        watched_apps,
    })
}

pub fn set_enabled(db_path: &str, enabled: bool, owner: Option<String>) -> rusqlite::Result<()> {
    open(db_path)?.execute(
        "INSERT INTO notification_capture_settings (id, enabled, reading_mode, owner_user_id)
         VALUES (1, ?1, 'server', ?2)
         ON CONFLICT (id) DO UPDATE SET enabled = ?1, owner_user_id = ?2",
        params![enabled, owner],
    )?;
    Ok(())
}

pub fn stop_server_reading(db_path: &str) -> rusqlite::Result<()> {
    turn_off(&open(db_path)?, Some(NotificationReadingMode::Server))
}

// Turning reading back on starts fresh: notifications posted before it are never captured.
pub fn set_reading_mode(db_path: &str, mode: NotificationReadingMode) -> rusqlite::Result<()> {
    let conn = open(db_path)?;
    if mode == NotificationReadingMode::Off {
        return turn_off(&conn, None);
    }
    conn.execute(
        "INSERT INTO notification_capture_settings (id, enabled, reading_mode)
         VALUES (1, 0, ?1)
         ON CONFLICT (id) DO UPDATE SET
             reading_since = CASE WHEN reading_mode = ?2 THEN ?3 ELSE reading_since END,
             reading_mode = ?1",
        params![
            mode_name(mode),
            mode_name(NotificationReadingMode::Off),
            now_secs()
        ],
    )?;
    Ok(())
}

fn turn_off(conn: &Connection, from: Option<NotificationReadingMode>) -> rusqlite::Result<()> {
    let tx = conn.unchecked_transaction()?;
    let off = mode_name(NotificationReadingMode::Off);
    let changed = match from {
        Some(from) => tx.execute(
            "UPDATE notification_capture_settings SET reading_mode = ?1 WHERE reading_mode = ?2",
            params![off, mode_name(from)],
        )?,
        None => tx.execute(
            "UPDATE notification_capture_settings SET reading_mode = ?1 WHERE reading_mode != ?1",
            [off],
        )?,
    };
    if changed > 0 {
        tx.execute(
            "DELETE FROM notification_captures WHERE state != ?1",
            [state_name(NotificationCaptureState::Done)],
        )?;
    }
    tx.commit()
}

pub fn watch_app(db_path: &str, app_id: &str, app_name: &str) -> rusqlite::Result<()> {
    open(db_path)?.execute(
        "INSERT OR IGNORE INTO notification_watched_apps (app_id, app_name, added_at)
         VALUES (?1, ?2, ?3)",
        params![app_id, app_name, now_secs()],
    )?;
    Ok(())
}

pub fn unwatch_app(db_path: &str, app_id: &str) -> rusqlite::Result<()> {
    open(db_path)?.execute(
        "DELETE FROM notification_watched_apps WHERE app_id = ?1",
        [app_id],
    )?;
    Ok(())
}

fn clear_all(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "DELETE FROM notification_captures;
         DELETE FROM notification_capture_settings;
         DELETE FROM notification_watched_apps;",
    )
}

pub fn clear(db_path: &str) -> rusqlite::Result<()> {
    clear_all(&open(db_path)?)
}

fn settings_path(uid: &str) -> String {
    format!("/api/users/{uid}/connectors/notifications/settings")
}

pub async fn write_mode(
    infra: &SharedInfra,
    auth_token: Option<&str>,
) -> Result<Option<NotificationWriteMode>, ApiError> {
    let uid = super::user_id(infra)?;
    let resp = infra.get(&settings_path(&uid), auth_token).await?;
    super::ok_or_err(resp.status, &resp.body)?;
    let settings: NotificationSettingsViewModel =
        serde_json::from_str(&resp.body).map_err(|e| ApiError::Parse {
            reason: e.to_string(),
        })?;
    Ok(settings.write_mode.map(|mode| match mode {
        WriteModeViewModel::Trusted => NotificationWriteMode::Trusted,
        WriteModeViewModel::Ghost => NotificationWriteMode::Ghost,
        WriteModeViewModel::Ask => NotificationWriteMode::Ask,
    }))
}

pub async fn set_write_mode(
    infra: &SharedInfra,
    mode: NotificationWriteMode,
    auth_token: Option<&str>,
) -> Result<(), ApiError> {
    let uid = super::user_id(infra)?;
    let body = serde_json::to_string(&UpdateNotificationSettingsRequestViewModel {
        write_mode: match mode {
            NotificationWriteMode::Trusted => WriteModeViewModel::Trusted,
            NotificationWriteMode::Ghost => WriteModeViewModel::Ghost,
            NotificationWriteMode::Ask => WriteModeViewModel::Ask,
        },
    })
    .map_err(|e| ApiError::Parse {
        reason: e.to_string(),
    })?;
    let resp = infra.put(&settings_path(&uid), &body, auth_token).await?;
    super::ok_or_err(resp.status, &resp.body)?;
    connectors::evict_connectors(infra, &uid);
    Ok(())
}

pub async fn disconnect(infra: &SharedInfra, auth_token: Option<&str>) -> Result<(), ApiError> {
    for connection in connectors::list_connections(infra, auth_token).await? {
        if connection.provider_kind == NOTIFICATIONS_PROVIDER_KIND && connection.status != "revoked"
        {
            connectors::revoke_connection(infra, &connection.id, auth_token).await?;
        }
    }
    logged(clear(&infra.db_path), ());
    Ok(())
}

fn sendable(conn: &Connection, send_text: bool) -> rusqlite::Result<Vec<Sendable>> {
    let mut stmt = conn.prepare(
        "SELECT id, app_id, app_name, posted_at, title, text, state, account_id, amount, currency,
                description, category_id
         FROM notification_captures WHERE state != 'done' ORDER BY posted_at",
    )?;
    let rows = stmt.query_map([], |row| {
        let title: Option<String> = row.get(4)?;
        let text: Option<String> = row.get(5)?;
        let content = match state_of(row, 6)? {
            NotificationCaptureState::Read => {
                let account_id: Option<String> = row.get(7)?;
                let amount: Option<String> = row.get(8)?;
                let parsed = account_id
                    .and_then(|id| Uuid::parse_str(&id).ok())
                    .zip(amount.and_then(|amount| Decimal::from_str(&amount).ok()));
                match parsed {
                    Some((account_id, amount)) => Some(NotificationContentViewModel::Parsed {
                        account_id,
                        amount: NonZeroAmount(amount),
                        currency: row.get::<_, Option<String>>(9)?.unwrap_or_default(),
                        description: row.get::<_, Option<String>>(10)?.unwrap_or_default(),
                        category_id: row.get(11)?,
                    }),
                    None => None,
                }
            }
            _ if send_text => Some(NotificationContentViewModel::Text {
                title: title.clone().unwrap_or_default(),
                text: text.clone().unwrap_or_default(),
            }),
            _ => None,
        };
        let Some(content) = content else {
            return Ok(None);
        };
        Ok(Some(Sendable {
            item: NotificationCaptureViewModel {
                id: row.get(0)?,
                app_id: row.get(1)?,
                app_name: row.get(2)?,
                posted_at: time::OffsetDateTime::from_unix_timestamp(row.get(3)?)
                    .unwrap_or(time::OffsetDateTime::UNIX_EPOCH),
                content,
            },
            title,
            text,
        }))
    })?;
    rows.filter_map(Result::transpose).collect()
}

fn rejected_items(body: &str) -> HashSet<usize> {
    serde_json::from_str::<ApiErrorResponse>(body)
        .map(|error| {
            error
                .errors
                .iter()
                .filter_map(|field| {
                    let index = field.field.strip_prefix("items[")?.split(']').next()?;
                    index.parse().ok()
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Every capture stays queued until a 200 answers for it: nothing is dropped on an error, except
/// items a 422 names, which the server will never take.
pub async fn upload(infra: &SharedInfra, auth_token: Option<&str>) -> NotificationUploadResult {
    let Some(uid) = infra.user_id() else {
        return NotificationUploadResult::NotSignedIn;
    };
    logged(
        upload_as(infra, auth_token, &uid).await,
        NotificationUploadResult::RetryLater,
    )
}

async fn upload_as(
    infra: &SharedInfra,
    auth_token: Option<&str>,
    uid: &str,
) -> rusqlite::Result<NotificationUploadResult> {
    let conn = open(&infra.db_path)?;
    let (enabled, mode, owner) = conn
        .query_row(
            "SELECT enabled, reading_mode, owner_user_id FROM notification_capture_settings
             WHERE id = 1",
            [],
            |row| {
                Ok((
                    row.get::<_, bool>(0)?,
                    mode_of(row, 1)?,
                    row.get::<_, Option<String>>(2)?,
                ))
            },
        )
        .optional()?
        .unwrap_or((false, NotificationReadingMode::Server, None));
    if !enabled || mode == NotificationReadingMode::Off {
        return Ok(NotificationUploadResult::NothingToSend);
    }
    if owner.as_deref() != Some(uid) {
        tracing::warn!("NotificationCaptures: the queue belongs to another user, wiping it");
        clear_all(&conn)?;
        return Ok(NotificationUploadResult::NothingToSend);
    }
    let mut send_text =
        mode == NotificationReadingMode::Server && infra.ai_features_enabled() != Some(false);
    let mut ai_disabled = false;
    let mut uploaded = false;
    let mut ledger_changed = false;
    let mut answered: HashSet<(String, Option<String>)> = HashSet::new();
    let path = format!("/api/users/{uid}/connectors/notifications");
    let result = 'rounds: loop {
        let (parsed, text): (Vec<Sendable>, Vec<Sendable>) = sendable(&conn, send_text)?
            .into_iter()
            .filter(|sent| !answered.contains(&(sent.item.id.clone(), sent.text.clone())))
            .partition(|sent| {
                matches!(
                    sent.item.content,
                    NotificationContentViewModel::Parsed { .. }
                )
            });
        if parsed.is_empty() && text.is_empty() {
            break if ai_disabled {
                NotificationUploadResult::AiFeaturesDisabled
            } else if uploaded {
                NotificationUploadResult::Uploaded { ledger_changed }
            } else {
                NotificationUploadResult::NothingToSend
            };
        }
        for chunk in parsed
            .chunks(MAX_ITEMS_PER_UPLOAD)
            .chain(text.chunks(MAX_ITEMS_PER_UPLOAD))
        {
            let body = match serde_json::to_string(&CreateNotificationCapturesRequestViewModel {
                items: chunk.iter().map(|sent| sent.item.clone()).collect(),
            }) {
                Ok(body) => body,
                Err(e) => {
                    tracing::error!("NotificationCaptures: request body failed: {e}");
                    break 'rounds NotificationUploadResult::RetryLater;
                }
            };
            let resp = match infra.post(&path, &body, auth_token).await {
                Ok(resp) => resp,
                Err(e) => {
                    tracing::warn!("NotificationCaptures: upload failed: {e}");
                    break 'rounds NotificationUploadResult::RetryLater;
                }
            };
            match resp.status {
                200..=299 => {
                    let Ok(response) = serde_json::from_str::<
                        CreateNotificationCapturesResponseViewModel,
                    >(&resp.body) else {
                        tracing::error!("NotificationCaptures: unreadable upload response");
                        break 'rounds NotificationUploadResult::RetryLater;
                    };
                    ledger_changed |= apply_results(&conn, chunk, response)?;
                    uploaded = true;
                    answered.extend(
                        chunk
                            .iter()
                            .map(|sent| (sent.item.id.clone(), sent.text.clone())),
                    );
                }
                401 => break 'rounds NotificationUploadResult::NotSignedIn,
                422 => {
                    let named = rejected_items(&resp.body);
                    let reject_all = (0..chunk.len()).all(|index| !named.contains(&index));
                    tracing::warn!(
                        "NotificationCaptures: server rejected {} item(s)",
                        if reject_all { chunk.len() } else { named.len() }
                    );
                    for (index, sent) in chunk.iter().enumerate() {
                        if reject_all || named.contains(&index) {
                            settle(
                                &conn,
                                &sent.item.id,
                                &sent.title,
                                &sent.text,
                                NotificationCaptureOutcome::Rejected,
                            )?;
                        }
                    }
                }
                status => match server_error(status, &resp.body) {
                    ApiError::AiFeaturesDisabled
                        if chunk.iter().any(|sent| {
                            matches!(sent.item.content, NotificationContentViewModel::Text { .. })
                        }) =>
                    {
                        infra.set_ai_features_enabled(false);
                        ai_disabled = true;
                        send_text = false;
                        continue 'rounds;
                    }
                    error => {
                        tracing::warn!("NotificationCaptures: upload failed: {error}");
                        break 'rounds NotificationUploadResult::RetryLater;
                    }
                },
            }
        }
    };
    if uploaded {
        connectors::evict_connectors(infra, uid);
        if ledger_changed {
            evict_transaction_caches(infra, uid);
        }
    }
    Ok(result)
}

fn apply_results(
    conn: &Connection,
    chunk: &[Sendable],
    response: CreateNotificationCapturesResponseViewModel,
) -> rusqlite::Result<bool> {
    let sent: HashMap<&str, &Sendable> = chunk
        .iter()
        .map(|sent| (sent.item.id.as_str(), sent))
        .collect();
    let mut ledger_changed = false;
    for result in response.results {
        let Some(sent) = sent.get(result.id.as_str()) else {
            continue;
        };
        let outcome = outcome_from(result.outcome);
        ledger_changed |= matches!(
            outcome,
            NotificationCaptureOutcome::Created | NotificationCaptureOutcome::Attached
        );
        conn.execute(
            "UPDATE notification_captures
             SET state = 'done', outcome = ?2, transaction_id = ?3, title = NULL, text = NULL,
                 account_id = CASE WHEN ?5 IS NULL THEN account_id ELSE ?4 END,
                 amount = COALESCE(?5, amount),
                 currency = COALESCE(?6, currency),
                 description = COALESCE(?7, description)
             WHERE id = ?1 AND title IS ?8 AND text IS ?9",
            params![
                result.id,
                outcome_name(outcome),
                result.transaction_id.map(|id| id.to_string()),
                result.account_id.map(|id| id.to_string()),
                result.amount.map(|amount| amount.to_string()),
                result.currency,
                result.description,
                sent.title,
                sent.text
            ],
        )?;
    }
    Ok(ledger_changed)
}

// Same rule as the server's `shows_amount`; keep the two in step.
fn shows_amount(text: &str, amount: Decimal) -> bool {
    let amount = amount.abs();
    number_runs(text).iter().any(|run| {
        let pieces: Vec<&str> = run.split(is_space).collect();
        (0..pieces.len()).any(|start| {
            (start + 1..=pieces.len())
                .any(|end| readings(&pieces[start..end].join(" ")).contains(&amount))
        })
    })
}

fn is_space(character: char) -> bool {
    matches!(character, ' ' | '\u{a0}' | '\u{202f}')
}

fn number_runs(text: &str) -> Vec<String> {
    let characters: Vec<char> = text.chars().collect();
    let mut runs = Vec::new();
    let mut run = String::new();
    for (index, &character) in characters.iter().enumerate() {
        let joins_digits = GROUP_SEPARATORS.contains(&character)
            && run.ends_with(|c: char| c.is_ascii_digit())
            && characters
                .get(index + 1)
                .is_some_and(|next| next.is_ascii_digit());
        if character.is_ascii_digit() || joins_digits {
            run.push(character);
        } else if !run.is_empty() {
            runs.push(std::mem::take(&mut run));
        }
    }
    if !run.is_empty() {
        runs.push(run);
    }
    runs
}

fn readings(number: &str) -> Vec<Decimal> {
    let groups: Vec<&str> = number.split(GROUP_SEPARATORS).collect();
    let [first, rest @ ..] = groups.as_slice() else {
        return Vec::new();
    };
    let mut readings = Vec::new();
    if rest.iter().all(|group| group.len() == 3) {
        readings.extend(Decimal::from_str(&groups.concat()).ok());
    }
    let decimal_mark = number.chars().rev().find(|c| GROUP_SEPARATORS.contains(c));
    if let (Some('.' | ','), [middle @ .., fraction]) = (decimal_mark, rest) {
        if middle.iter().all(|group| group.len() == 3) {
            let whole = [*first].iter().chain(middle).copied().collect::<String>();
            readings.extend(Decimal::from_str(&format!("{whole}.{fraction}")).ok());
        }
    }
    readings
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use wiremock::matchers::{body_string_contains, method, path};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    use super::*;
    use crate::store::{AuthProvider, CredentialStore};

    const USER: &str = "00000000-0000-0000-0000-000000000000";
    const ACCOUNT: &str = "11111111-1111-1111-1111-111111111111";

    struct NoAuth;

    #[async_trait::async_trait]
    impl AuthProvider for NoAuth {
        async fn get_token(&self) -> Option<String> {
            None
        }

        fn get_user_id(&self) -> Option<String> {
            None
        }
    }

    struct NoCredentials;

    impl CredentialStore for NoCredentials {
        fn load_refresh_token(&self) -> Option<String> {
            None
        }

        fn save_refresh_token(&self, _token: String) {}

        fn clear_refresh_token(&self) {}
    }

    fn temp_db() -> String {
        std::env::temp_dir()
            .join(format!("sverto-notifications-{}.db", Uuid::new_v4()))
            .to_string_lossy()
            .into_owned()
    }

    async fn signed_in(server: &MockServer, db: &str) -> SharedInfra {
        let _ = rustls::crypto::ring::default_provider().install_default();
        let infra = SharedInfra::new(
            server.uri(),
            60,
            db.to_string(),
            Arc::new(NoAuth),
            Arc::new(NoCredentials),
        );
        *infra.user_id.lock().unwrap() = Some(USER.to_string());
        infra
    }

    fn input(id: &str, key: &str, text: &str) -> NotificationCaptureInput {
        NotificationCaptureInput {
            id: id.to_string(),
            app_id: "com.revolut.revolut".to_string(),
            app_name: "Revolut".to_string(),
            key: key.to_string(),
            posted_at: now_secs(),
            title: "Revolut".to_string(),
            text: text.to_string(),
        }
    }

    fn payment(amount: &str) -> OnDeviceNotificationReading {
        OnDeviceNotificationReading::Payment {
            account_id: Some(ACCOUNT.to_string()),
            amount: amount.to_string(),
            currency: "eur".to_string(),
            description: "Tesco".to_string(),
            category_id: None,
        }
    }

    fn find(db: &str, id: &str) -> NotificationCapture {
        captures(db, "")
            .unwrap()
            .into_iter()
            .find(|capture| capture.id == id)
            .unwrap()
    }

    #[test]
    fn an_update_of_a_shown_notification_keeps_its_first_id() {
        let db = temp_db();
        assert!(capture(
            &db,
            input("first", "0|revolut|7", "Pending: €12.50 at Tesco")
        )
        .unwrap());
        assert!(capture(&db, input("second", "0|revolut|7", "Paid €12.50 at Tesco")).unwrap());

        let queued = pending(&db).unwrap();
        assert_eq!(queued.len(), 1);
        assert_eq!(queued[0].id, "first");
        assert_eq!(queued[0].text.as_deref(), Some("Paid €12.50 at Tesco"));

        notification_removed(&db, "0|revolut|7").unwrap();
        assert!(capture(&db, input("third", "0|revolut|7", "Paid €3.10 at Pret")).unwrap());
        let _ = std::fs::remove_file(db);
    }

    #[test]
    fn a_reading_of_text_that_changed_since_is_dropped() {
        let db = temp_db();
        capture(&db, input("a", "k1", "Approve €40.00 at Zara?")).unwrap();
        let read = find(&db, "a");
        capture(&db, input("a2", "k1", "Paid €40.00 at Zara")).unwrap();
        record_on_device_reading(&db, &read, OnDeviceNotificationReading::NotAPayment).unwrap();

        let current = find(&db, "a");
        assert_eq!(current.state, NotificationCaptureState::Unread);
        assert_eq!(current.text.as_deref(), Some("Paid €40.00 at Zara"));

        record_on_device_reading(&db, &current, OnDeviceNotificationReading::NotAPayment).unwrap();
        assert_eq!(find(&db, "a").title, None);
        assert!(capture(&db, input("a3", "k1", "Paid €41.00 at Zara")).unwrap());
        assert_eq!(find(&db, "a").state, NotificationCaptureState::Unread);
        let _ = std::fs::remove_file(db);
    }

    #[test]
    fn an_on_device_amount_missing_from_the_text_is_ignored() {
        let db = temp_db();
        capture(&db, input("a", "k1", "Paid €4.20 at Pret")).unwrap();
        capture(&db, input("b", "k2", "Paid €1 234,56 at IKEA")).unwrap();
        record_on_device_reading(&db, &find(&db, "a"), payment("-42.00")).unwrap();
        record_on_device_reading(&db, &find(&db, "b"), payment("-1234.56")).unwrap();

        let a = find(&db, "a");
        assert_eq!(
            (a.state, a.outcome),
            (
                NotificationCaptureState::Done,
                Some(NotificationCaptureOutcome::Ignored)
            )
        );
        assert_eq!(find(&db, "b").state, NotificationCaptureState::Read);
        let _ = std::fs::remove_file(db);
    }

    #[test]
    fn pruning_keeps_captures_that_still_need_something() {
        let db = temp_db();
        let old = now_secs() - KEEP_FOR_SECS - 60;
        for (id, state, outcome) in [
            ("added", "done", Some("created")),
            ("ignored", "done", Some("ignored")),
            ("unrouted", "done", Some("unrouted")),
            ("unread", "unread", None),
            ("read", "read", None),
        ] {
            capture(
                &db,
                NotificationCaptureInput {
                    posted_at: old,
                    ..input(id, id, "Paid €1.00")
                },
            )
            .unwrap();
            open(&db)
                .unwrap()
                .execute(
                    "UPDATE notification_captures SET state = ?2, outcome = ?3 WHERE id = ?1",
                    params![id, state, outcome],
                )
                .unwrap();
        }
        prune(&db).unwrap();

        let mut left: Vec<String> = captures(&db, "")
            .unwrap()
            .into_iter()
            .map(|c| c.id)
            .collect();
        left.sort();
        assert_eq!(left, ["read", "unread", "unrouted"]);
        let _ = std::fs::remove_file(db);
    }

    #[tokio::test]
    async fn captures_stay_queued_until_a_200_answers_for_them() {
        let server = MockServer::start().await;
        let db = temp_db();
        let infra = signed_in(&server, &db).await;
        set_enabled(&db, true, Some(USER.to_string())).unwrap();
        capture(&db, input("text", "k1", "Paid €12.50 at Tesco")).unwrap();
        capture(&db, input("parsed", "k2", "Paid €4.20 at Pret")).unwrap();
        record_on_device_reading(&db, &find(&db, "parsed"), payment("-4.20")).unwrap();
        let endpoint = format!("/api/users/{USER}/connectors/notifications");

        Mock::given(method("POST"))
            .respond_with(ResponseTemplate::new(503))
            .mount(&server)
            .await;
        assert_eq!(
            upload(&infra, None).await,
            NotificationUploadResult::RetryLater
        );
        assert_eq!(pending(&db).unwrap().len(), 2);

        server.reset().await;
        Mock::given(method("POST"))
            .and(path(&endpoint))
            .and(body_string_contains(r#""kind":"text""#))
            .respond_with(ResponseTemplate::new(403).set_body_string(
                r#"{"error_type":"AiFeaturesDisabled","message":"AI features are off.","errors":[]}"#,
            ))
            .with_priority(1)
            .mount(&server)
            .await;
        Mock::given(method("POST"))
            .and(path(&endpoint))
            .respond_with(ResponseTemplate::new(200).set_body_string(format!(
                r#"{{"results":[{{"id":"parsed","outcome":"created","transaction_id":"{ACCOUNT}","account_id":"{ACCOUNT}","amount":-4.20,"currency":"EUR","description":"Pret"}}]}}"#
            )))
            .with_priority(2)
            .mount(&server)
            .await;
        assert_eq!(
            upload(&infra, None).await,
            NotificationUploadResult::AiFeaturesDisabled
        );
        assert!(pending(&db).unwrap().is_empty());
        assert_eq!(
            settings(&db).unwrap().reading_mode,
            NotificationReadingMode::Off
        );
        let sent = find(&db, "parsed");
        assert_eq!(sent.outcome, Some(NotificationCaptureOutcome::Created));
        assert_eq!((sent.title, sent.text), (None, None));

        drop(infra);
        let _ = std::fs::remove_file(db);
    }

    #[tokio::test]
    async fn a_large_queue_is_sent_and_kept_chunk_by_chunk() {
        let server = MockServer::start().await;
        let db = temp_db();
        let infra = signed_in(&server, &db).await;
        set_enabled(&db, true, Some(USER.to_string())).unwrap();
        for index in 0..30 {
            let id = format!("n{index:02}");
            capture(
                &db,
                NotificationCaptureInput {
                    posted_at: now_secs() - 100 + index,
                    ..input(&id, &id, "Paid €1.00 at Tesco")
                },
            )
            .unwrap();
        }
        let first_chunk = (0..MAX_ITEMS_PER_UPLOAD)
            .map(|index| format!(r#"{{"id":"n{index:02}","outcome":"ignored"}}"#))
            .collect::<Vec<_>>()
            .join(",");
        Mock::given(method("POST"))
            .respond_with(
                ResponseTemplate::new(200)
                    .set_body_string(format!(r#"{{"results":[{first_chunk}]}}"#)),
            )
            .up_to_n_times(1)
            .with_priority(1)
            .mount(&server)
            .await;
        Mock::given(method("POST"))
            .respond_with(ResponseTemplate::new(503))
            .with_priority(2)
            .mount(&server)
            .await;

        assert_eq!(
            upload(&infra, None).await,
            NotificationUploadResult::RetryLater
        );
        let requests = server.received_requests().await.unwrap();
        assert_eq!(requests.len(), 2);
        let queued: Vec<String> = pending(&db).unwrap().into_iter().map(|c| c.id).collect();
        assert_eq!(queued, ["n25", "n26", "n27", "n28", "n29"]);

        drop(infra);
        let _ = std::fs::remove_file(db);
    }

    #[tokio::test]
    async fn another_users_queue_is_wiped_instead_of_uploaded() {
        let server = MockServer::start().await;
        let db = temp_db();
        let infra = signed_in(&server, &db).await;
        set_enabled(&db, true, Some(Uuid::new_v4().to_string())).unwrap();
        capture(&db, input("text", "k1", "Paid €12.50 at Tesco")).unwrap();

        assert_eq!(
            upload(&infra, None).await,
            NotificationUploadResult::NothingToSend
        );
        assert!(server.received_requests().await.unwrap().is_empty());
        assert!(captures(&db, "").unwrap().is_empty());
        assert!(!settings(&db).unwrap().enabled);

        drop(infra);
        let _ = std::fs::remove_file(db);
    }
}
