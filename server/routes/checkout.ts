import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type pg from 'pg'
import type { Config } from '../lib/config.js'
import { normalizeKenyanPhone } from '../lib/phone.js'
import { requireUser } from '../lib/session.js'
import { applyPaymentSuccess, mockCompleteIfNeeded, stkClient } from '../lib/checkout.js'

const CheckoutBody = z.object({
  appSlug: z.string().min(1).max(80),
  organisation: z.string().max(200).optional(),
  note: z.string().max(2000).optional(),
  phone: z.string().min(9).max(20),
})

const MIN_KSH = 10

export function checkoutRouter(pool: pg.Pool, config: Config): Router {
  const r = Router()
  r.use(requireUser)

  r.post('/', async (req, res, next) => {
    try {
      const parsed = CheckoutBody.safeParse(req.body)
      if (!parsed.success) {
        res.status(422).json({ detail: 'Invalid checkout payload.' })
        return
      }
      const phone = normalizeKenyanPhone(parsed.data.phone)
      if (!phone) {
        res.status(422).json({ detail: 'Use a Kenyan mobile number.' })
        return
      }
      const { rows: appRows } = await pool.query<{
        id: string
        price_ksh: number | null
        slug: string
      }>(`SELECT id, price_ksh, slug FROM apps WHERE slug = $1 AND published = true`, [
        parsed.data.appSlug,
      ])
      const app = appRows[0]
      if (!app?.price_ksh || app.price_ksh < MIN_KSH) {
        res.status(422).json({ detail: 'This app is not available for self-serve purchase yet.' })
        return
      }
      const { rows: owned } = await pool.query(
        `SELECT 1 FROM app_entitlements e
         JOIN apps a ON a.id = e.app_id
         WHERE e.user_id = $1 AND a.slug = $2 AND e.revoked_at IS NULL`,
        [req.user!.id, parsed.data.appSlug],
      )
      if (owned.length) {
        res.status(409).json({ detail: 'You already own this app.' })
        return
      }
      const orderId = randomUUID()
      const paymentId = randomUUID()
      await pool.query(
        `INSERT INTO orders (id, user_id, app_id, organisation, note, total_ksh, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
        [
          orderId,
          req.user!.id,
          app.id,
          parsed.data.organisation ?? null,
          parsed.data.note ?? null,
          app.price_ksh,
        ],
      )
      const stk = stkClient(pool, config)
      let stkRes
      try {
        stkRes = await stk.push({
          phone,
          amountKsh: app.price_ksh,
          accountRef: orderId.replace(/-/g, '').slice(0, 12),
          email: req.user!.email,
        })
      } catch {
        await pool.query(`UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = $1`, [
          orderId,
        ])
        res.status(502).json({ detail: 'M-Pesa did not accept the payment request. Try again.' })
        return
      }
      await pool.query(
        `INSERT INTO payments (id, order_id, provider, checkout_request_id, merchant_request_id, status)
         VALUES ($1, $2, $3, $4, $5, 'pending')`,
        [
          paymentId,
          orderId,
          config.PAYMENT_PROVIDER === 'mock' ? 'mock' : 'paystack',
          stkRes.checkoutRequestId,
          stkRes.merchantRequestId,
        ],
      )
      await mockCompleteIfNeeded(pool, config, stkRes.checkoutRequestId)
      res.status(201).json({
        orderId,
        totalKsh: app.price_ksh,
        checkoutRequestId: stkRes.checkoutRequestId,
        paymentMode: config.PAYMENT_PROVIDER,
      })
    } catch (err) {
      next(err)
    }
  })

  r.get('/:orderId/status', async (req, res, next) => {
    try {
      const orderId = z.string().uuid().safeParse(req.params.orderId)
      if (!orderId.success) {
        res.status(422).json({ detail: 'Invalid order id.' })
        return
      }
      const { rows: orderRows } = await pool.query<{ status: string; total_ksh: number }>(
        `SELECT status, total_ksh FROM orders WHERE id = $1 AND user_id = $2`,
        [orderId.data, req.user!.id],
      )
      const order = orderRows[0]
      if (!order) {
        res.status(404).json({ detail: 'Order not found.' })
        return
      }
      if (order.status === 'paid' || order.status === 'refunded') {
        res.json({ status: order.status, paid: order.status === 'paid' })
        return
      }
      const { rows: payRows } = await pool.query<{
        checkout_request_id: string
        status: string
        receipt: string | null
      }>(
        `SELECT checkout_request_id, status, receipt FROM payments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [orderId.data],
      )
      const pay = payRows[0]
      if (!pay) {
        res.json({ status: order.status, paid: false })
        return
      }
      if (pay.status === 'succeeded' || order.status === 'paid') {
        res.json({ status: 'paid', paid: true, receipt: pay.receipt })
        return
      }
      if (config.PAYMENT_PROVIDER !== 'mock' && pay.checkout_request_id) {
        const stk = stkClient(pool, config)
        const queried = await stk.query(pay.checkout_request_id)
        if (queried.resultCode === '0') {
          await applyPaymentSuccess(pool, config, pay.checkout_request_id, queried.resultDesc)
          res.json({ status: 'paid', paid: true, receipt: queried.resultDesc })
          return
        }
        if (queried.resultCode !== '4999') {
          await pool.query(
            `UPDATE payments SET status = 'failed', updated_at = now() WHERE order_id = $1`,
            [orderId.data],
          )
          await pool.query(
            `UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = $1`,
            [orderId.data],
          )
          res.json({ status: 'failed', paid: false })
          return
        }
      }
      res.json({ status: order.status, paid: false })
    } catch (err) {
      next(err)
    }
  })

  return r
}