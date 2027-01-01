import type pg from 'pg'
import type { Quote } from '../../src/lib/quoteCalculator.js'

export type QuoteStatus = 'in_progress' | 'quotation_sent'

export type QuoteProgress = {
  stepIndex: number
  clientType: '' | 'individual' | 'organization'
  answers: Record<string, string>
  addonIds: string[]
  addonOptions: Record<string, string[]>
}

export type SavedQuote = {
  id: string
  serviceId: string
  status: QuoteStatus
  quote: Quote | null
  progress: QuoteProgress | null
}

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

function progressFromQuote(quote: Quote): QuoteProgress {
  return {
    stepIndex: 2,
    clientType: quote.clientType,
    answers: quote.answers,
    addonIds: quote.selectedAddonIds,
    addonOptions: quote.addonOptions,
  }
}

/** Keeps the latest quote for each service a user has requested. */
export async function saveQuote(pool: pg.Pool, userId: string, quote: Quote): Promise<void> {
  await pool.query(
    `INSERT INTO quotes (user_id, service_id, status, quote, progress)
     VALUES ($1, $2, 'quotation_sent', $3, $4)
     ON CONFLICT (user_id, service_id)
     DO UPDATE SET
       quote = EXCLUDED.quote,
       progress = EXCLUDED.progress,
       status = 'quotation_sent',
       updated_at = now()`,
    [userId, quote.serviceId, toJsonb(quote), toJsonb(progressFromQuote(quote))],
  )
}

/** Remembers where a quotation request was left, without replacing an issued quote. */
export async function saveQuoteProgress(
  pool: pg.Pool,
  userId: string,
  serviceId: string,
  progress: QuoteProgress,
): Promise<void> {
  await pool.query(
    `INSERT INTO quotes (user_id, service_id, status, quote, progress)
     VALUES ($1, $2, 'in_progress', NULL, $3)
     ON CONFLICT (user_id, service_id)
     DO UPDATE SET
       progress = EXCLUDED.progress,
       status = CASE
         WHEN quotes.status = 'quotation_sent' THEN quotes.status
         ELSE 'in_progress'
       END,
       updated_at = now()`,
    [userId, serviceId, toJsonb(progress)],
  )
}

export async function listQuotes(pool: pg.Pool, userId: string): Promise<SavedQuote[]> {
  const { rows } = await pool.query<SavedQuote>(
    `SELECT id, service_id AS "serviceId", status, quote, progress
     FROM quotes
     WHERE user_id = $1
     ORDER BY updated_at DESC`,
    [userId],
  )
  return rows
}
