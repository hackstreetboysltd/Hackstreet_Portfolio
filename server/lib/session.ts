import { randomBytes } from 'node:crypto'
import type { Request, Response, NextFunction } from 'express'
import type pg from 'pg'
import type { Config } from './config.js'
import { isStaffEmail } from './config.js'

export const SESSION_COOKIE = 'hs_sid'
const SESSION_MS = 7 * 24 * 60 * 60 * 1000

export type SessionUser = {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  isStaff: boolean
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser
    }
  }
}

function cookieOpts(config: Config) {
  return {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MS,
  }
}

export async function createSession(
  pool: pg.Pool,
  res: Response,
  config: Config,
  userId: string,
  previousSid?: string,
): Promise<void> {
  if (previousSid) {
    await pool.query('DELETE FROM sessions WHERE id = $1', [previousSid])
  }
  const id = randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + SESSION_MS)
  await pool.query(
    'INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)',
    [id, userId, expires],
  )
  res.cookie(SESSION_COOKIE, id, cookieOpts(config))
}

export async function destroySession(
  pool: pg.Pool,
  req: Request,
  res: Response,
  config: Config,
): Promise<void> {
  const sid = req.cookies?.[SESSION_COOKIE]
  if (sid) {
    await pool.query('DELETE FROM sessions WHERE id = $1', [sid])
  }
  res.clearCookie(SESSION_COOKIE, { ...cookieOpts(config), maxAge: 0 })
}

export function attachSession(pool: pg.Pool, config: Config) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const sid = req.cookies?.[SESSION_COOKIE]
    if (!sid) {
      next()
      return
    }
    try {
      const { rows } = await pool.query<{
        id: string
        email: string
        display_name: string | null
        avatar_url: string | null
        expires_at: Date
      }>(
        `SELECT u.id, u.email, u.display_name, u.avatar_url, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.id = $1`,
        [sid],
      )
      const row = rows[0]
      if (!row || new Date(row.expires_at).getTime() < Date.now()) {
        if (row) await pool.query('DELETE FROM sessions WHERE id = $1', [sid])
        next()
        return
      }
      req.user = {
        id: row.id,
        email: row.email,
        display_name: row.display_name,
        avatar_url: row.avatar_url,
        isStaff: isStaffEmail(row.email, config),
      }
    } catch {
      /* ignore session load errors */
    }
    next()
  }
}

export function requireUser(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({
      type: 'https://httpstatuses.com/401',
      title: 'Unauthorized',
      status: 401,
      detail: 'Sign in to continue.',
    })
    return
  }
  next()
}

export function requireStaff(config: Config) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user?.isStaff) {
      res.status(403).json({
        type: 'https://httpstatuses.com/403',
        title: 'Forbidden',
        status: 403,
        detail: 'Staff access only.',
      })
      return
    }
    next()
  }
}