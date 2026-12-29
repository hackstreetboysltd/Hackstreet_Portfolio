import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type pg from 'pg'
import type { Config } from '../lib/config.js'
import { googleOAuthConfig } from '../lib/config.js'
import {
  exchangeGoogleCode,
  googleAuthorizationUrl,
  planGoogleAccount,
  verifyGoogleIdToken,
} from '../lib/google.js'
import { createSession, destroySession, SESSION_COOKIE } from '../lib/session.js'

const GoogleCallbackBody = z.object({
  code: z.string().min(8).max(8192),
  verifier: z.string().regex(/^[A-Za-z0-9\-._~]{43,128}$/),
})

export function authRouter(pool: pg.Pool, config: Config): Router {
  const r = Router()

  r.get('/google', (_req, res) => {
    const oauth = googleOAuthConfig(config)
    if (!oauth) {
      res.json({ enabled: false })
      return
    }
    res.json({
      enabled: true,
      clientId: oauth.clientId,
      redirectUri: oauth.redirectUri,
    })
  })

  r.get('/google/callback', (req, res) => {
    const q = req.query as Record<string, string | undefined>
    const error = q.error ? `?error=${encodeURIComponent(q.error)}` : ''
    const code = q.code ? `&code=${encodeURIComponent(q.code)}` : ''
    const state = q.state ? `&state=${encodeURIComponent(q.state)}` : ''
    res.redirect(302, `${config.PUBLIC_APP_URL}/auth/google${error}${code}${state}`)
  })

  r.post('/google/callback', async (req, res) => {
    const oauth = googleOAuthConfig(config)
    if (!oauth) {
      res.status(503).json({ detail: 'Google sign-in is not configured.', code: 'google_off' })
      return
    }
    const parsed = GoogleCallbackBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ detail: 'Invalid OAuth payload.', code: 'google_state' })
      return
    }
    try {
      const idToken = await exchangeGoogleCode(oauth, parsed.data.code, parsed.data.verifier)
      const claims = await verifyGoogleIdToken(idToken, oauth.clientId)
      const [subRows, emailRows] = await Promise.all([
        pool.query('SELECT * FROM users WHERE google_sub = $1', [claims.sub]),
        pool.query('SELECT * FROM users WHERE email = $1', [claims.email]),
      ])
      const bySub = subRows.rows[0]
      const byEmail = emailRows.rows[0]
      const plan = planGoogleAccount(bySub, byEmail, claims.sub)
      let userId: string
      if (plan === 'conflict') {
        res.status(409).json({ detail: 'Email linked to another Google account.', code: 'google_conflict' })
        return
      }
      if (plan === 'use-sub' && bySub) {
        userId = bySub.id
        if (claims.displayName) {
          await pool.query('UPDATE users SET display_name = $1 WHERE id = $2', [
            claims.displayName,
            userId,
          ])
        }
      } else if (plan === 'link-email' && byEmail) {
        userId = byEmail.id
        await pool.query(
          'UPDATE users SET google_sub = $1, display_name = COALESCE($2, display_name) WHERE id = $3',
          [claims.sub, claims.displayName, userId],
        )
      } else {
        userId = randomUUID()
        await pool.query(
          'INSERT INTO users (id, email, google_sub, display_name) VALUES ($1, $2, $3, $4)',
          [userId, claims.email, claims.sub, claims.displayName],
        )
      }
      const previousSid = req.cookies?.[SESSION_COOKIE]
      await createSession(pool, res, config, userId, previousSid)
      res.json({ ok: true })
    } catch {
      res.status(502).json({ detail: 'Google sign-in failed.', code: 'google_network' })
    }
  })

  r.get('/me', (req, res) => {
    if (!req.user) {
      res.status(401).json({
        type: 'https://httpstatuses.com/401',
        title: 'Unauthorized',
        status: 401,
        detail: 'Sign in to continue.',
      })
      return
    }
    res.json({
      id: req.user.id,
      email: req.user.email,
      displayName: req.user.display_name,
      isStaff: req.user.isStaff,
    })
  })

  r.post('/logout', async (req, res) => {
    await destroySession(pool, req, res, config)
    res.json({ ok: true })
  })

  return r
}