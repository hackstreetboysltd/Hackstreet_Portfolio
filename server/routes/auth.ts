import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type pg from 'pg'
import type { Config } from '../lib/config.js'
import { googleOAuthConfig, isStaffEmail } from '../lib/config.js'
import {
  exchangeGoogleCode,
  planGoogleAccount,
  verifyGoogleIdToken,
} from '../lib/google.js'
import {
  googleCallbackErrorCode,
  googleCallbackHandoff,
  googleJsonStatus,
  type GoogleLoginError,
} from '../lib/google-errors.js'
import { createSession, destroySession, SESSION_COOKIE } from '../lib/session.js'

const GoogleCallbackBody = z.object({
  code: z.string().min(8).max(8192),
  verifier: z.string().regex(/^[A-Za-z0-9\-._~]{43,128}$/),
})

function publicUser(user: {
  id: string
  email: string
  display_name: string | null
  avatar_url?: string | null
}, config: Config) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    avatarUrl: user.avatar_url ?? null,
    isStaff: isStaffEmail(user.email, config),
  }
}

function googleJsonFail(
  res: { status: (n: number) => { json: (b: unknown) => void } },
  code: GoogleLoginError,
): void {
  const status = googleJsonStatus(code)
  const title =
    status === 409
      ? 'Conflict'
      : status === 502
        ? 'Bad Gateway'
        : status === 503
          ? 'Service Unavailable'
          : 'Bad Request'
  res.status(status).json({
    type: `https://httpstatuses.com/${status}`,
    title,
    status,
    detail: 'Google sign-in did not complete.',
    code,
  })
}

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
    res.redirect(302, googleCallbackHandoff(q, config.PUBLIC_APP_URL))
  })

  r.post('/google/callback', async (req, res) => {
    const fail = (code: GoogleLoginError): void => {
      console.warn('google_auth_failed', { code })
      googleJsonFail(res, code)
    }
    const oauth = googleOAuthConfig(config)
    if (!oauth) {
      fail('google_off')
      return
    }
    const parsed = GoogleCallbackBody.safeParse(req.body)
    if (!parsed.success) {
      fail('google_state')
      return
    }
    try {
      const idToken = await exchangeGoogleCode(oauth, parsed.data.code, parsed.data.verifier)
      const claims = await verifyGoogleIdToken(idToken, oauth.clientId, {
        trustFreshExchange: true,
      })
      const [subRows, emailRows] = await Promise.all([
        pool.query('SELECT * FROM users WHERE google_sub = $1', [claims.sub]),
        pool.query('SELECT * FROM users WHERE email = $1', [claims.email]),
      ])
      const bySub = subRows.rows[0]
      const byEmail = emailRows.rows[0]
      const plan = planGoogleAccount(bySub, byEmail, claims.sub)
      let profile: {
        id: string
        email: string
        display_name: string | null
        avatar_url: string | null
      }
      if (plan === 'conflict') {
        fail('google_conflict')
        return
      }
      if (plan === 'use-sub' && bySub) {
        profile = bySub
        if (claims.displayName || claims.pictureUrl) {
          await pool.query(
            `UPDATE users
             SET display_name = COALESCE($1, display_name),
                 avatar_url = COALESCE($2, avatar_url)
             WHERE id = $3`,
            [claims.displayName, claims.pictureUrl, bySub.id],
          )
          profile = {
            ...bySub,
            display_name: claims.displayName ?? bySub.display_name,
            avatar_url: claims.pictureUrl ?? bySub.avatar_url ?? null,
          }
        }
      } else if (plan === 'link-email' && byEmail) {
        await pool.query(
          `UPDATE users
           SET google_sub = $1,
               display_name = COALESCE($2, display_name),
               avatar_url = COALESCE($3, avatar_url)
           WHERE id = $4`,
          [claims.sub, claims.displayName, claims.pictureUrl, byEmail.id],
        )
        profile = {
          ...byEmail,
          google_sub: claims.sub,
          display_name: claims.displayName ?? byEmail.display_name,
          avatar_url: claims.pictureUrl ?? byEmail.avatar_url ?? null,
        }
      } else {
        const userId = randomUUID()
        await pool.query(
          'INSERT INTO users (id, email, google_sub, display_name, avatar_url) VALUES ($1, $2, $3, $4, $5)',
          [userId, claims.email, claims.sub, claims.displayName, claims.pictureUrl],
        )
        profile = {
          id: userId,
          email: claims.email,
          display_name: claims.displayName,
          avatar_url: claims.pictureUrl,
        }
      }
      const previousSid = req.cookies?.[SESSION_COOKIE]
      await createSession(pool, res, config, profile.id, previousSid)
      res.json(publicUser(profile, config))
    } catch (err) {
      const code = googleCallbackErrorCode(err)
      const hint = err instanceof Error ? err.message.slice(0, 48) : 'unknown'
      console.warn('google_auth_failed', { code, hint })
      fail(code)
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
      avatarUrl: req.user.avatar_url,
      isStaff: req.user.isStaff,
    })
  })

  r.post('/logout', async (req, res) => {
    await destroySession(pool, req, res, config)
    res.json({ ok: true })
  })

  return r
}