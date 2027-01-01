import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import express from 'express'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Config } from '../lib/config.js'
import { sendReceiptEmail } from '../lib/email.js'
import { emailRouter } from './email.js'

const config = {
  PUBLIC_APP_URL: 'https://example.com',
  COMPANY_EMAIL: 'team@example.com',
  EMAILJS_SERVICE_ID: 'svc',
  EMAILJS_TEMPLATE_ID: 'tpl',
  EMAILJS_PUBLIC_KEY: 'pub',
  EMAILJS_PRIVATE_KEY: 'priv',
} as Config

const user = { id: 'u1', email: 'client@example.com', display_name: 'Client', isStaff: false }
const realFetch = globalThis.fetch

type Sent = { user_id: string; accessToken: string; template_params: Record<string, string> }
let sent: Sent[]
let providerStatus: number[]
let counts: { sender_hour: number; total_day: number }
let queries: string[]
let server: Server | undefined

const pool = {
  query: vi.fn(async (sql: string, _params?: unknown[]) => {
    queries.push(sql)
    if (sql.startsWith('INSERT')) return { rows: [{ id: '1' }] }
    if (sql.startsWith('SELECT')) return { rows: [counts] }
    return { rows: [] }
  }),
}

async function start({ signedIn = true, cfg = config } = {}) {
  const app = express()
  app.use(express.json())
  app.use((req, _res, next) => {
    if (signedIn) req.user = user
    next()
  })
  app.use('/api/email', emailRouter(pool as never, cfg, 0))
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s))
  })
  const { port } = server.address() as AddressInfo
  return (path: string, body: unknown) =>
    realFetch(`http://127.0.0.1:${port}/api/email/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
}

const quote = {
  reference: 'HS-20261230-AB12',
  serviceId: 'website',
  clientType: 'individual',
  answers: { timeline: 'Flexible' },
  selectedAddonIds: [],
  addonOptions: {},
}
const collab = {
  intent: 'A service we can build',
  target: 'Custom software',
  name: 'Visitor',
  email: 'visitor@example.com',
  message: 'Hello',
}
const question = { appSlug: 'app', appName: 'App', question: 'Does it work offline?' }

beforeEach(() => {
  sent = []
  providerStatus = []
  counts = { sender_hour: 1, total_day: 1 }
  queries = []
  pool.query.mockClear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(String(init.body)))
      return new Response('result', { status: providerStatus.shift() ?? 200 })
    }),
  )
})

afterEach(() => {
  server?.close()
  server = undefined
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('emailRouter', () => {
  it('requires sign-in for quotes and questions', async () => {
    const post = await start({ signedIn: false })
    expect((await post('quote', quote)).status).toBe(401)
    expect((await post('question', question)).status).toBe(401)
    expect(sent).toHaveLength(0)
  })

  it('sends a server-priced quote to the session user and a copy to the company', async () => {
    const post = await start()
    const res = await post('quote', { ...quote, email: 'other@example.com', totalMin: 1 })
    expect(res.status).toBe(200)
    expect(sent).toHaveLength(2)
    expect(sent[0]).toMatchObject({ user_id: 'pub', accessToken: 'priv' })
    expect(sent[0].template_params).toMatchObject({
      to_email: 'client@example.com',
      reply_to: 'team@example.com',
    })
    expect(sent[0].template_params.body).toContain('KES 15,000 – 30,000')
    expect(sent[0].template_params.body).toContain(quote.reference)
    expect(sent[1].template_params).toMatchObject({
      to_email: 'team@example.com',
      reply_to: 'client@example.com',
    })
  })

  it('rejects invalid quotes', async () => {
    const post = await start()
    expect((await post('quote', { ...quote, serviceId: 'nope' })).status).toBe(422)
    expect((await post('quote', { ...quote, reference: 'anything' })).status).toBe(422)
    expect(queries).toHaveLength(0)
  })

  it('saves the server-priced quote for the session user, even without email', async () => {
    const post = await start({ cfg: { PUBLIC_APP_URL: 'https://example.com' } as Config })
    expect((await post('quote', { ...quote, totalMin: 1 })).status).toBe(503)
    const [sql, params] = pool.query.mock.calls[0]
    expect(sql).toContain('INSERT INTO quotes')
    expect(params?.slice(0, 2)).toEqual(['u1', 'website'])
    expect(JSON.parse(String(params?.[2]))).toMatchObject({
      reference: quote.reference,
      totalMin: 15000,
    })
    expect(JSON.parse(String(params?.[3]))).toMatchObject({
      stepIndex: 2,
      clientType: 'individual',
    })
  })

  it('still sends the quote when saving it fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('db down'))
    const post = await start()
    expect((await post('quote', quote)).status).toBe(200)
    expect(sent).toHaveLength(2)
  })

  it('releases quota when sending fails', async () => {
    providerStatus = [400]
    const post = await start()
    expect((await post('quote', quote)).status).toBe(502)
    expect(queries).toContain('DELETE FROM email_sends WHERE id = $1')
  })

  it('still succeeds when only the company copy fails', async () => {
    providerStatus = [200, 400]
    const post = await start()
    expect((await post('quote', quote)).status).toBe(200)
  })

  it('enforces send limits', async () => {
    counts = { sender_hour: 6, total_day: 6 }
    const post = await start()
    expect((await post('quote', quote)).status).toBe(429)
    expect(sent).toHaveLength(0)
  })

  it('reports missing configuration', async () => {
    const post = await start({ cfg: { PUBLIC_APP_URL: 'https://example.com' } as Config })
    expect((await post('quote', quote)).status).toBe(503)
  })

  it('accepts public collaboration requests and validates them', async () => {
    const post = await start({ signedIn: false })
    expect((await post('collab', { ...collab, email: 'bad' })).status).toBe(422)
    expect((await post('collab', collab)).status).toBe(200)
    expect(sent[0].template_params).toMatchObject({
      to_email: 'team@example.com',
      reply_to: 'visitor@example.com',
    })
  })

  it('sends product questions to the company', async () => {
    const post = await start()
    expect((await post('question', question)).status).toBe(200)
    expect(sent[0].template_params).toMatchObject({
      to_email: 'team@example.com',
      reply_to: 'client@example.com',
      cta_url: 'https://example.com/products/app',
    })
  })
})

describe('sendReceiptEmail', () => {
  it('logs provider failures without throwing', async () => {
    providerStatus = [403]
    await sendReceiptEmail(config, {
      toEmail: 'buyer@example.com',
      buyerName: 'Buyer',
      appName: 'App',
      totalKsh: 1500,
      receipt: 'R1',
      launchUrl: null,
      productUrl: 'https://example.com/products/app',
    })
    expect(sent[0].template_params.body).toContain('KES 1,500')
    expect(console.error).toHaveBeenCalled()
  })
})
