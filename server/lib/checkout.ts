import type pg from 'pg'
import type { Config } from './config.js'
import { paystackStkClient } from './paystack.js'
import { sendReceiptEmail } from './email.js'

export async function expectedSubunitsForRef(
  pool: pg.Pool,
  checkoutRequestId: string,
): Promise<number> {
  const { rows } = await pool.query<{ total_ksh: number }>(
    `SELECT o.total_ksh FROM payments p
     JOIN orders o ON o.id = p.order_id
     WHERE p.checkout_request_id = $1`,
    [checkoutRequestId],
  )
  const total = rows[0]?.total_ksh
  if (!total) throw new Error('payment_not_found')
  return total * 100
}

export async function applyPaymentSuccess(
  pool: pg.Pool,
  config: Config,
  checkoutRequestId: string,
  receipt: string,
): Promise<void> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows: payRows } = await client.query<{
      id: string
      order_id: string
      status: string
    }>(
      'SELECT id, order_id, status FROM payments WHERE checkout_request_id = $1 FOR UPDATE',
      [checkoutRequestId],
    )
    const pay = payRows[0]
    if (!pay || pay.status === 'succeeded') {
      await client.query('COMMIT')
      return
    }
    await client.query(
      `UPDATE payments SET status = 'succeeded', receipt = $1, updated_at = now() WHERE id = $2`,
      [receipt, pay.id],
    )
    const { rows: orderRows } = await client.query<{
      id: string
      user_id: string
      app_id: string
      status: string
      total_ksh: number
      organisation: string | null
      note: string | null
    }>(
      `SELECT id, user_id, app_id, status, total_ksh, organisation, note FROM orders WHERE id = $1 FOR UPDATE`,
      [pay.order_id],
    )
    const order = orderRows[0]
    if (!order || order.status === 'paid') {
      await client.query('COMMIT')
      return
    }
    await client.query(
      `UPDATE orders SET status = 'paid', updated_at = now() WHERE id = $1`,
      [order.id],
    )
    const { rows: entRows } = await client.query(
      `SELECT id FROM app_entitlements
       WHERE user_id = $1 AND app_id = $2 AND revoked_at IS NULL`,
      [order.user_id, order.app_id],
    )
    if (!entRows.length) {
      await client.query(
        `INSERT INTO app_entitlements (user_id, app_id, order_id, provisioned_at)
         VALUES ($1, $2, $3, now())`,
        [order.user_id, order.app_id, order.id],
      )
    }
    await client.query('COMMIT')

    const { rows: meta } = await pool.query<{
      email: string
      display_name: string | null
      app_name: string
      launch_url: string | null
      slug: string
    }>(
      `SELECT u.email, u.display_name, a.name AS app_name, a.launch_url, a.slug
       FROM users u, apps a
       WHERE u.id = $1 AND a.id = $2`,
      [order.user_id, order.app_id],
    )
    const m = meta[0]
    if (m) {
      await sendReceiptEmail(config, {
        toEmail: m.email,
        buyerName: m.display_name ?? m.email,
        appName: m.app_name,
        totalKsh: order.total_ksh,
        receipt,
        launchUrl: m.launch_url,
        productUrl: `${config.PUBLIC_APP_URL}/products/${m.slug}`,
      })
    }
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export function stkClient(pool: pg.Pool, config: Config) {
  if (config.PAYMENT_PROVIDER === 'mock') {
    return {
      async push() {
        return {
          checkoutRequestId: `mock-${Date.now()}`,
          merchantRequestId: 'mock',
        }
      },
      async query(checkoutRequestId: string) {
        if (checkoutRequestId.startsWith('mock-')) {
          return { resultCode: '0', resultDesc: `MOCK${checkoutRequestId.slice(-8)}` }
        }
        return { resultCode: '4999', resultDesc: 'pending' }
      },
    }
  }
  if (!config.PAYSTACK_SECRET_KEY) throw new Error('paystack_not_configured')
  return paystackStkClient(
    { secretKey: config.PAYSTACK_SECRET_KEY },
    (ref) => expectedSubunitsForRef(pool, ref),
  )
}

export async function mockCompleteIfNeeded(
  pool: pg.Pool,
  config: Config,
  checkoutRequestId: string,
): Promise<void> {
  if (config.PAYMENT_PROVIDER !== 'mock') return
  if (!checkoutRequestId.startsWith('mock-')) return
  await applyPaymentSuccess(pool, config, checkoutRequestId, `MOCK${checkoutRequestId.slice(-8)}`)
}