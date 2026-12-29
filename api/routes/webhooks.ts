import { Router } from 'express'
import type pg from 'pg'
import type { Config } from '../lib/config.js'
import { paystackSignatureOk } from '../lib/paystack.js'
import { applyPaymentSuccess } from '../lib/checkout.js'

export function webhooksRouter(pool: pg.Pool, config: Config): Router {
  const r = Router()

  r.post('/paystack', async (req, res) => {
    if (config.PAYMENT_PROVIDER !== 'paystack' || !config.PAYSTACK_SECRET_KEY) {
      res.status(404).end()
      return
    }
    const raw = req.body as Buffer
    if (!Buffer.isBuffer(raw)) {
      res.status(400).end()
      return
    }
    const signature = req.header('x-paystack-signature')
    if (!paystackSignatureOk(raw, signature, config.PAYSTACK_SECRET_KEY)) {
      res.status(401).end()
      return
    }
    let json: { event?: string; data?: { reference?: string } }
    try {
      json = JSON.parse(raw.toString('utf8')) as typeof json
    } catch {
      res.status(400).end()
      return
    }
    if (json.event !== 'charge.success') {
      res.status(200).json({ received: true })
      return
    }
    const reference = json.data?.reference
    if (!reference) {
      res.status(200).json({ received: true })
      return
    }
    try {
      const { rows } = await pool.query<{ total_ksh: number }>(
        `SELECT o.total_ksh FROM payments p
         JOIN orders o ON o.id = p.order_id
         WHERE p.checkout_request_id = $1`,
        [reference],
      )
      if (!rows[0]) {
        res.status(200).json({ received: true })
        return
      }
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${config.PAYSTACK_SECRET_KEY}` },
          signal: AbortSignal.timeout(15_000),
        },
      )
      const verifyJson = (await verifyRes.json()) as {
        data?: { status?: string; amount?: number; receipt_number?: string; reference?: string }
      }
      const data = verifyJson.data
      if (data?.status !== 'success' || data.amount !== rows[0].total_ksh * 100) {
        res.status(200).json({ received: true })
        return
      }
      const receipt =
        typeof data.receipt_number === 'string' ? data.receipt_number : reference.slice(0, 64)
      await applyPaymentSuccess(pool, config, reference, receipt)
    } catch {
      /* still acknowledge webhook */
    }
    res.status(200).json({ received: true })
  })

  return r
}