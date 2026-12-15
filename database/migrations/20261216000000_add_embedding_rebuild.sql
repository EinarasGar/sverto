-- Which embedding model produced the stored vectors. No row means the vectors shipped with the
-- built-in categories (gemini/gemini-embedding-2-preview).
CREATE TABLE embedding_model_state (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
    model TEXT NOT NULL,
    complete BOOLEAN NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rows whose vectors still need recomputing after the embedding model changed.
CREATE TABLE embedding_rebuild_queue (
    kind TEXT NOT NULL CHECK (kind IN ('category', 'asset', 'group', 'transaction')),
    int_id INT,
    uuid_id UUID,
    CHECK ((int_id IS NULL) <> (uuid_id IS NULL))
);

CREATE UNIQUE INDEX embedding_rebuild_queue_key
    ON embedding_rebuild_queue (kind, coalesce(int_id::text, uuid_id::text));
