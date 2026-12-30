import type pg from 'pg'
import type { Quote } from '../../src/lib/quoteCalculator.js'

export type SavedQuote = { id: string; status: 'quotation_sent'; quote: Quote }

/** Postgres rejects NUL characters and unpaired surrogates in JSONB. */
function toJsonb(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    typeof item === 'string'
      ? item
          .replace(/\u0000/g, '')
          .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD')
      : item,
  )
}

/** Keeps the latest quote for each service a user has requested. */
export async function saveQuote(pool: pg.Pool, userId: string, quote: Quote): Promise<void> {
  await pool.query(
    `INSERT INTO quotes (user_id, service_id, quote) VALUES ($1, $2, $3)
     ON CONFLICT (user_id, service_id)
     DO UPDATE SET quote = EXCLUDED.quote, updated_at = now()`,
    [userId, quote.serviceId, toJsonb(quote)],
  )
}

export async function listQuotes(pool: pg.Pool, userId: string): Promise<SavedQuote[]> {
  const { rows } = await pool.query<SavedQuote>(
    'SELECT id, status, quote FROM quotes WHERE user_id = $1 ORDER BY updated_at DESC',
    [userId],
  )
  return rows
}
