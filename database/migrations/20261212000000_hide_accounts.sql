ALTER TABLE account RENAME COLUMN active TO hidden;
UPDATE account SET hidden = NOT hidden;
ALTER TABLE account ALTER COLUMN hidden SET DEFAULT false;
