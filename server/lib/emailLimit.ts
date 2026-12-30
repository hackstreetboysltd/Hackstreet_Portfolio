import type pg from 'pg'

export type EmailKind = 'quote' | 'question' | 'collab'

/** Per sender each hour, and across all senders each day, to protect the EmailJS quota. */
export const EMAIL_LIMITS: Record<EmailKind, { perSenderHour: number; totalDay: number }> = {
  quote: { perSenderHour: 5, totalDay: 20 },
  question: { perSenderHour: 5, totalDay: 20 },
  collab: { perSenderHour: 3, totalDay: 15 },
}

/**
 * Records a send and returns its id, or null when a limit is reached.
 * The row is inserted before counting so concurrent requests cannot slip past the limit.
 */
export async function reserveEmailSend(
  pool: pg.Pool,
  kind: EmailKind,
  sender: string,
): Promise<string | null> {
  await pool.query(`DELETE FROM email_sends WHERE created_at < now() - interval '2 days'`)
  const { rows: inserted } = await pool.query<{ id: string }>(
    'INSERT INTO email_sends (kind, sender) VALUES ($1, $2) RETURNING id',
    [kind, sender],
  )
  const id = inserted[0].id
  const { rows } = await pool.query<{ sender_hour: number; total_day: number }>(
    `SELECT
       COUNT(*) FILTER (WHERE sender = $2 AND created_at > now() - interval '1 hour')::int AS sender_hour,
       COUNT(*)::int AS total_day
     FROM email_sends
     WHERE kind = $1 AND created_at > now() - interval '1 day'`,
    [kind, sender],
  )
  const limit = EMAIL_LIMITS[kind]
  if (rows[0].sender_hour > limit.perSenderHour || rows[0].total_day > limit.totalDay) {
    await releaseEmailSend(pool, id)
    return null
  }
  return id
}

export async function releaseEmailSend(pool: pg.Pool, id: string): Promise<void> {
  await pool.query('DELETE FROM email_sends WHERE id = $1', [id])
}
