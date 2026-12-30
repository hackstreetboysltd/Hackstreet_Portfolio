import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type pg from 'pg'
import type { Config } from '../lib/config.js'
import { parseAppRow, rowToPublicApp } from '../lib/apps.js'
import { requireUser, requireStaff } from '../lib/session.js'

const AppBody = z.object({
  slug: z.string().min(1).max(80),
  name: z.string().min(1).max(200),
  brandName: z.string().max(200).default(''),
  aliases: z.array(z.string()).default([]),
  logo: z.string().default(''),
  cardHue: z.array(z.string()).default([]),
  job: z.string().default(''),
  description: z.string().default(''),
  audience: z.string().default(''),
  sector: z.string().default(''),
  does: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  image: z.string().default(''),
  alt: z.string().default(''),
  cardImage: z.string().default(''),
  cardAlt: z.string().default(''),
  priceKsh: z.number().int().min(10).nullable().optional(),
  launchUrl: z.union([z.string().url(), z.literal('')]).nullable().optional(),
  published: z.boolean().default(true),
})

function appInsertValues(body: z.infer<typeof AppBody>, id: string) {
  return [
    id,
    body.slug,
    body.name,
    body.brandName ?? '',
    JSON.stringify(body.aliases),
    body.logo,
    JSON.stringify(body.cardHue),
    body.job,
    body.description,
    body.audience,
    body.sector,
    JSON.stringify(body.does),
    body.featured,
    body.image,
    body.alt,
    body.cardImage,
    body.cardAlt,
    body.priceKsh ?? null,
    body.launchUrl ?? null,
    body.published,
  ]
}

export function adminRouter(pool: pg.Pool, config: Config): Router {
  const r = Router()
  r.use(requireUser)
  r.use(requireStaff(config))

  r.get('/apps', async (_req, res, next) => {
    try {
      const { rows } = await pool.query(`SELECT * FROM apps ORDER BY name ASC`)
      res.json({ apps: rows.map((row) => rowToPublicApp(parseAppRow(row))) })
    } catch (err) {
      next(err)
    }
  })

  r.post('/apps', async (req, res, next) => {
    try {
      const parsed = AppBody.safeParse(req.body)
      if (!parsed.success) {
        res.status(422).json({ detail: 'Invalid app payload.' })
        return
      }
      const id = randomUUID()
      await pool.query(
        `INSERT INTO apps (
          id, slug, name, brand_name, aliases, logo, card_hue, job, description, audience, sector, does,
          featured, image, alt, card_image, card_alt, price_ksh, launch_url, published
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)`,
        appInsertValues(parsed.data, id),
      )
      const { rows } = await pool.query(`SELECT * FROM apps WHERE id = $1`, [id])
      res.status(201).json({ app: rowToPublicApp(parseAppRow(rows[0])) })
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'code' in err && err.code === '23505') {
        res.status(409).json({ detail: 'Slug already exists.' })
        return
      }
      next(err)
    }
  })

  r.get('/apps/:id', async (req, res, next) => {
    try {
      const { rows } = await pool.query(`SELECT * FROM apps WHERE id = $1`, [req.params.id])
      if (!rows[0]) {
        res.status(404).json({ detail: 'Not found.' })
        return
      }
      res.json({ app: rowToPublicApp(parseAppRow(rows[0])) })
    } catch (err) {
      next(err)
    }
  })

  r.patch('/apps/:id', async (req, res, next) => {
    try {
      const parsed = AppBody.partial().safeParse(req.body)
      if (!parsed.success) {
        res.status(422).json({ detail: 'Invalid app payload.' })
        return
      }
      const fields: string[] = []
      const values: unknown[] = []
      let i = 1
      const map: Record<string, unknown> = {
        slug: parsed.data.slug,
        name: parsed.data.name,
        brand_name: parsed.data.brandName,
        aliases: parsed.data.aliases ? JSON.stringify(parsed.data.aliases) : undefined,
        logo: parsed.data.logo,
        card_hue: parsed.data.cardHue ? JSON.stringify(parsed.data.cardHue) : undefined,
        job: parsed.data.job,
        description: parsed.data.description,
        audience: parsed.data.audience,
        sector: parsed.data.sector,
        does: parsed.data.does ? JSON.stringify(parsed.data.does) : undefined,
        featured: parsed.data.featured,
        image: parsed.data.image,
        alt: parsed.data.alt,
        card_image: parsed.data.cardImage,
        card_alt: parsed.data.cardAlt,
        price_ksh: parsed.data.priceKsh,
        launch_url: parsed.data.launchUrl,
        published: parsed.data.published,
      }
      for (const [col, val] of Object.entries(map)) {
        if (val !== undefined) {
          fields.push(`${col} = $${i}`)
          values.push(val)
          i += 1
        }
      }
      if (!fields.length) {
        res.status(422).json({ detail: 'No fields to update.' })
        return
      }
      fields.push(`updated_at = now()`)
      values.push(req.params.id)
      await pool.query(`UPDATE apps SET ${fields.join(', ')} WHERE id = $${i}`, values)
      const { rows } = await pool.query(`SELECT * FROM apps WHERE id = $1`, [req.params.id])
      if (!rows[0]) {
        res.status(404).json({ detail: 'Not found.' })
        return
      }
      res.json({ app: rowToPublicApp(parseAppRow(rows[0])) })
    } catch (err) {
      next(err)
    }
  })

  r.delete('/apps/:id', async (req, res, next) => {
    try {
      const { rowCount } = await pool.query(`DELETE FROM apps WHERE id = $1`, [req.params.id])
      if (!rowCount) {
        res.status(404).json({ detail: 'Not found.' })
        return
      }
      res.json({ deleted: true })
    } catch (err) {
      next(err)
    }
  })

  r.get('/orders', async (_req, res, next) => {
    try {
      const { rows } = await pool.query(
        `SELECT o.id, o.status, o.total_ksh, o.organisation, o.note, o.refund_note, o.created_at,
                u.email AS user_email, u.display_name AS user_name,
                a.slug AS app_slug, a.name AS app_name,
                p.receipt, p.checkout_request_id, p.status AS payment_status
         FROM orders o
         JOIN users u ON u.id = o.user_id
         JOIN apps a ON a.id = o.app_id
         LEFT JOIN LATERAL (
           SELECT receipt, checkout_request_id, status FROM payments
           WHERE order_id = o.id ORDER BY created_at DESC LIMIT 1
         ) p ON true
         ORDER BY o.created_at DESC
         LIMIT 200`,
      )
      res.json({ orders: rows })
    } catch (err) {
      next(err)
    }
  })

  r.post('/orders/:id/refund', async (req, res, next) => {
    try {
      const orderId = z.string().uuid().safeParse(req.params.id)
      if (!orderId.success) {
        res.status(422).json({ detail: 'Invalid order id.' })
        return
      }
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        const { rows } = await client.query<{
          status: string
          user_id: string
          app_id: string
        }>(`SELECT status, user_id, app_id FROM orders WHERE id = $1 FOR UPDATE`, [orderId.data])
        const order = rows[0]
        if (!order) {
          await client.query('ROLLBACK')
          res.status(404).json({ detail: 'Order not found.' })
          return
        }
        if (order.status === 'refunded') {
          await client.query('ROLLBACK')
          res.status(409).json({ detail: 'That order is already refunded.' })
          return
        }
        if (order.status !== 'paid') {
          await client.query('ROLLBACK')
          res.status(409).json({ detail: 'Only paid orders can be refunded.' })
          return
        }
        await client.query(
          `UPDATE orders SET status = 'refunded', refund_note = $1, updated_at = now() WHERE id = $2`,
          ['Refund recorded in admin. Reverse payment in Paystack dashboard.', orderId.data],
        )
        await client.query(
          `UPDATE app_entitlements SET revoked_at = now()
           WHERE user_id = $1 AND app_id = $2 AND revoked_at IS NULL`,
          [order.user_id, order.app_id],
        )
        await client.query('COMMIT')
        const { rows: payRows } = await pool.query<{ receipt: string | null }>(
          `SELECT receipt FROM payments WHERE order_id = $1 AND status = 'succeeded' ORDER BY created_at DESC LIMIT 1`,
          [orderId.data],
        )
        res.json({
          refunded: true,
          mpesa: config.PAYMENT_PROVIDER === 'paystack' ? 'manual_paystack_refund' : 'local_mock',
          receipt: payRows[0]?.receipt ?? null,
        })
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      } finally {
        client.release()
      }
    } catch (err) {
      next(err)
    }
  })

  return r
}