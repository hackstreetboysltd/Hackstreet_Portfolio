ALTER TABLE quotes DROP CONSTRAINT IF EXISTS quotes_status_check;

ALTER TABLE quotes
  ALTER COLUMN quote DROP NOT NULL,
  ALTER COLUMN status SET DEFAULT 'in_progress';

ALTER TABLE quotes
  ADD COLUMN IF NOT EXISTS progress JSONB;

ALTER TABLE quotes
  ADD CONSTRAINT quotes_status_check
  CHECK (status IN ('in_progress', 'quotation_sent'));
