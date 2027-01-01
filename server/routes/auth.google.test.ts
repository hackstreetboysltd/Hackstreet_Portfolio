import cookieParser from 'cookie-parser'
import express from 'express'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Config } from '../lib/config.js'
import { authRouter } from './auth.js'

const exchangeGoogleCode = vi.fn()
const verifyGoogleIdToken = vi.fn()
const planGoogleAccount = vi.fn()
const createSession = vi.fn()

vi.mock('../lib/google.js', () => ({
  exchangeGoogleCode: (...args: unknown[]) => exchangeGoogleCode(...args),
  verifyGoogleIdToken: (...args: unknown[]) => verifyGoogleIdToken(...args),
  planGoogleAccount: (...args: unknown[]) => planGoogleAccount(...args),
}))

vi.mock('../lib/session.js', () => ({
  SESSION_COOKIE: 'hs_sid',
  createSession: (...args: unknown[]) => createSession(...args),
  destroySession: vi.fn(),
}))

const config = {
  PUBLIC_APP_URL: 'http://127.0.0.1:5173',
  GOOGLE_CLIENT_ID: 'id',
  GOOGLE_CLIENT_SECRET: 'secret',
  GOOGLE_REDIRECT_URI: 'http://127.0.0.1:5173/api/auth/google/callback',
  STAFF_EMAILS: 'staff@example.com',
  SESSION_SECRET: 'test-secret-16chars',
  COOKIE_SECURE: false,
} as Config

function appWithRouter() {
  const pool = {
    query: vi.fn(),
  }
  const app = express()
  app.use(cookieParser())
  app.use(express.json())
  app.use('/api/auth', authRouter(pool as never, config))
  return { app, pool }
}

describe('authRouter google callback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    exchangeGoogleCode.mockResolvedValue('id-token')
    verifyGoogleIdToken.mockResolvedValue({
      sub: 'sub-1',
      email: 'user@example.com',
      displayName: 'User',
      pictureUrl: 'https://lh3.googleusercontent.com/a/photo=s96-c',
    })
    createSession.mockResolvedValue(undefined)
  })

  it('GET callback redirects malformed handoff to google_state', async () => {
    const { app } = appWithRouter()
    await new Promise<void>((resolve, reject) => {
      const server = app.listen(0, async () => {
        const port = (server.address() as { port: number }).port
        try {
          const response = await fetch(
            `http://127.0.0.1:${port}/api/auth/google/callback?code=short`,
            { redirect: 'manual' },
          )
          expect(response.status).toBe(302)
          const location = response.headers.get('location') ?? ''
          expect(location).toContain('/auth/google')
          expect(location).toContain('error=google_state')
          server.close(() => resolve())
        } catch (err) {
          server.close(() => reject(err))
        }
      })
    })
  })

  it('POST callback returns user profile on happy path', async () => {
    const { app, pool } = appWithRouter()
    planGoogleAccount.mockReturnValue('create')
    pool.query.mockResolvedValue({ rows: [] })

    await new Promise<void>((resolve, reject) => {
      const server = app.listen(0, async () => {
        const port = (server.address() as { port: number }).port
        try {
          const response = await fetch(
            `http://127.0.0.1:${port}/api/auth/google/callback`,
            {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                code: 'auth-code-value',
                verifier: 'v'.repeat(43),
              }),
            },
          )
          expect(response.status).toBe(200)
          const body = (await response.json()) as {
            email: string
            displayName: string
            avatarUrl: string | null
            isStaff: boolean
          }
          expect(body.email).toBe('user@example.com')
          expect(body.displayName).toBe('User')
          expect(body.avatarUrl).toBe('https://lh3.googleusercontent.com/a/photo=s96-c')
          expect(body.isStaff).toBe(false)
          expect(createSession).toHaveBeenCalledOnce()
          expect(verifyGoogleIdToken).toHaveBeenCalledWith('id-token', 'id', {
            trustFreshExchange: true,
          })
          server.close(() => resolve())
        } catch (err) {
          server.close(() => reject(err))
        }
      })
    })
  })

  it('POST callback maps token failure to google_network', async () => {
    const { app } = appWithRouter()
    exchangeGoogleCode.mockRejectedValue(new Error('token_http'))

    await new Promise<void>((resolve, reject) => {
      const server = app.listen(0, async () => {
        const port = (server.address() as { port: number }).port
        try {
          const response = await fetch(
            `http://127.0.0.1:${port}/api/auth/google/callback`,
            {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                code: 'auth-code-value',
                verifier: 'v'.repeat(43),
              }),
            },
          )
          expect(response.status).toBe(502)
          const body = (await response.json()) as { code: string }
          expect(body.code).toBe('google_network')
          server.close(() => resolve())
        } catch (err) {
          server.close(() => reject(err))
        }
      })
    })
  })
})