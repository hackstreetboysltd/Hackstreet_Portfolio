import { Router } from 'express'
import { z } from 'zod'
import type pg from 'pg'
import { requireUser } from '../lib/session.js'
import { listQuotes, saveQuoteProgress } from '../lib/quotes.js'
import { getCustomService } from '../../src/data/customServices.js'

const shortText = (max: number) => z.string().trim().min(1).max(max)

const ProgressBody = z.object({
  stepIndex: z.number().int().min(0).max(2),
  clientType: z.union([z.literal(''), z.enum(['individual', 'organization'])]),
  answers: z.record(z.string().max(40), z.string().max(120)),
  addonIds: z.array(shortText(40)).max(10),
  addonOptions: z.record(z.string().max(40), z.array(shortText(40)).max(10)).default({}),
})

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

  r.put('/quotes/:serviceId', requireUser, async (req, res, next) => {
    const serviceId = Array.isArray(req.params.serviceId)
      ? req.params.serviceId[0]
      : req.params.serviceId
    if (!serviceId || !getCustomService(serviceId)) {
      res.status(422).json({ detail: 'Unknown service.' })
      return
    }
    const parsed = ProgressBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(422).json({ detail: 'Invalid quote progress.' })
      return
    }
    try {
      await saveQuoteProgress(pool, req.user!.id, serviceId, parsed.data)
      res.json({ ok: true })
    } catch (err) {
      next(err)
    }
  })

  return r
}
