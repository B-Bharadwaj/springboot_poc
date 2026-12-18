-- Archiving: inactive products are hidden but keep their row; existing products stay active.
ALTER TABLE products ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;
