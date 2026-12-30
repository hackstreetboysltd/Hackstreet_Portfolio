CREATE TABLE IF NOT EXISTS quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  service_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'quotation_sent'
    CHECK (status IN ('quotation_sent')),
  -- Snapshot of the server-priced quote, so later price changes do not alter it.
  quote JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, service_id)
);
