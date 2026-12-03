-- apalis-postgres 1.x keeps its migration history in apalis._sqlx_migrations; before 1.0 it
-- shared ours. Move its rows there so its migrator finds them, and re-stamp the one migration
-- 1.0 rewrote (CREATE SCHEMA IF NOT EXISTS). Any other checksum is left for sqlx to reject.
CREATE SCHEMA IF NOT EXISTS apalis;

CREATE TABLE IF NOT EXISTS apalis._sqlx_migrations (
    version BIGINT PRIMARY KEY,
    description TEXT NOT NULL,
    installed_on TIMESTAMPTZ NOT NULL DEFAULT now(),
    success BOOLEAN NOT NULL,
    checksum BYTEA NOT NULL,
    execution_time BIGINT NOT NULL
);

WITH apalis_versions (version) AS (
    VALUES
        (20220530084123), (20220709210445), (20230330210841), (20230408110421),
        (20230408234928), (20240225141841), (20250210092135), (20250223193249),
        (20250307001101), (20250404160441), (20250722071207), (20251018164839),
        (20251018164912), (20251018165007), (20251018165033), (20251018165056),
        (20251018165121), (20251225090252), (20260508093314)
),
moved AS (
    DELETE FROM public._sqlx_migrations m
    USING apalis_versions a
    WHERE m.version = a.version
    RETURNING m.*
)
INSERT INTO apalis._sqlx_migrations
SELECT * FROM moved
ON CONFLICT (version) DO NOTHING;

UPDATE apalis._sqlx_migrations
SET checksum = decode('d0839c6f57a379769dc27ccd581feb3d2709239c8f138e05271c9e3c760c4517a78a4d8912ab3d63b074b28d15ec74e9', 'hex')
WHERE version = 20220530084123
  AND checksum = decode('0e2ae5fd117c32925d7ff4ba4f26368269fba7706bf1c3e9578a763a3e2acc5fd44c8edf2aa25e7c0ac1c6ebc8e95a9a', 'hex');
