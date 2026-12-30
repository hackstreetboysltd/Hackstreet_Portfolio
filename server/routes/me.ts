import { Router } from 'express'
import type pg from 'pg'
import { requireUser } from '../lib/session.js'
import { listQuotes } from '../lib/quotes.js'

export function meRouter(pool: pg.Pool): Router {
  const r = Router()

  r.get('/entitlements', requireUser, async (req, res, next) => {
    try {
      const { rows } = await pool.query<{
        slug: string
        launch_url: string | null
        name: string
      }>(
        `SELECT a.slug, a.launch_url, a.name
         FROM app_entitlements e
         JOIN apps a ON a.id = e.app_id
         WHERE e.user_id = $1 AND e.revoked_at IS NULL`,
        [req.user!.id],
      )
      res.json({
        entitlements: rows.map((row) => ({
          slug: row.slug,
          launchUrl: row.launch_url,
          name: row.name,
        })),
      })
    } catch (err) {
      next(err)
    }
  })

  r.get('/quotes', requireUser, async (req, res, next) => {
    try {
      res.json({ quotes: await listQuotes(pool, req.user!.id) })
    } catch (err) {
      next(err)
    }
  })

  return r
}