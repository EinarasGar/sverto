INSERT INTO connector_provider (kind, display_name) VALUES
    ('notifications', 'Payment notifications')
ON CONFLICT (kind) DO NOTHING;

ALTER TABLE connector_connection
    ADD COLUMN write_mode TEXT CHECK (write_mode IN ('trusted', 'ghost', 'ask'));

ALTER TABLE held_transactions
    ADD COLUMN category_id INT REFERENCES transaction_categories(id) ON DELETE SET NULL;

ALTER TABLE held_transactions
    ADD COLUMN same_as_held_id UUID REFERENCES held_transactions(id) ON DELETE CASCADE;
