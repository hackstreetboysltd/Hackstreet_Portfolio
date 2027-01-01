import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import express from 'express'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { meRouter } from './me.js'

const user = {
  id: 'u1',
  email: 'client@example.com',
  display_name: 'Client',
  avatar_url: null,
  isStaff: false,
}

let server: Server | undefined
let queries: { sql: string; params?: unknown[] }[]
let listed: unknown[]

const pool = {
  query: vi.fn(async (sql: string, params?: unknown[]) => {
    queries.push({ sql, params })
    if (sql.includes('FROM quotes')) return { rows: listed }
    return { rows: [] }
  }),
}

async function start({ signedIn = true } = {}) {
  const app = express()
  app.use(express.json())
  app.use((req, _res, next) => {
    if (signedIn) req.user = user
    next()
  })
  app.use('/api/me', meRouter(pool as never))
  server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, () => resolve(s))
  })
  const { port } = server.address() as AddressInfo
  return {
    get: (path: string) => fetch(`http://127.0.0.1:${port}/api/me/${path}`),
    put: (path: string, body: unknown) =>
      fetch(`http://127.0.0.1:${port}/api/me/${path}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
  }
}

const progress = {
  stepIndex: 0,
  clientType: '',
  answers: {},
  addonIds: [],
  addonOptions: {},
}

beforeEach(() => {
  queries = []
  listed = []
  pool.query.mockClear()
})

afterEach(() => {
  server?.close()
  server = undefined
})

describe('meRouter quotes', () => {
  it('requires sign-in to save progress', async () => {
    const api = await start({ signedIn: false })
    expect((await api.put('quotes/website', progress)).status).toBe(401)
    expect(queries).toHaveLength(0)
  })

  it('rejects unknown services and invalid progress', async () => {
    const api = await start()
    expect((await api.put('quotes/nope', progress)).status).toBe(422)
    expect((await api.put('quotes/website', { ...progress, stepIndex: 9 })).status).toBe(422)
    expect(queries).toHaveLength(0)
  })

  it('upserts in-progress quotation state for the session user', async () => {
    const api = await start()
    const res = await api.put('quotes/website', progress)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    const saved = queries.find((entry) => entry.sql.includes('INSERT INTO quotes'))
    expect(saved?.params?.slice(0, 2)).toEqual(['u1', 'website'])
    expect(JSON.parse(String(saved?.params?.[2]))).toEqual(progress)
    expect(saved?.sql).toContain("'in_progress'")
  })

  it('lists saved quotations including unfinished requests', async () => {
    listed = [
      {
        id: 'q1',
        serviceId: 'website',
        status: 'in_progress',
        quote: null,
        progress,
      },
    ]
    const api = await start()
    const res = await api.get('quotes')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ quotes: listed })
  })
})
