CREATE TABLE counterparties (
    id      UUID PRIMARY KEY DEFAULT uuidv7(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name    TEXT NOT NULL
);

CREATE UNIQUE INDEX unique_counterparty_name ON counterparties(user_id, LOWER(name));

CREATE TABLE transaction_counterparties (
    transaction_id  UUID PRIMARY KEY REFERENCES transaction(id) ON DELETE CASCADE,
    counterparty_id UUID NOT NULL REFERENCES counterparties(id) ON DELETE CASCADE
);

CREATE INDEX idx_transaction_counterparties_counterparty_id ON transaction_counterparties(counterparty_id);

ALTER TABLE import_line_classifications ADD COLUMN counterparty TEXT;
ALTER TABLE import_parsed_lines ADD COLUMN counterparty TEXT;
