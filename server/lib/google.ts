import {
  createPublicKey,
  createVerify,
  timingSafeEqual,
} from 'node:crypto'
import { z } from 'zod'

const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token'
const GOOGLE_JWKS = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com'])
const SKEW_MS = 60_000
const TOKEN_MAX = 8192

const TokenBody = z.object({
  id_token: z.string().min(20).max(TOKEN_MAX),
})

const JwtHeader = z.object({
  alg: z.literal('RS256'),
  kid: z.string().min(1).max(128),
})

const JwtPayload = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  exp: z.number().int(),
  sub: z.string().min(1).max(255),
  email: z.string().email().max(255),
  email_verified: z.union([z.literal(true), z.literal('true')]),
  name: z.string().max(200).optional(),
  picture: z.unknown().optional(),
})

const JwksBody = z.object({
  keys: z.array(z.record(z.string(), z.unknown())).max(32),
})

export type GoogleOAuthConfig = {
  clientId: string
  clientSecret: string
  redirectUri: string
}

export type GoogleClaims = {
  sub: string
  email: string
  displayName: string | null
  pictureUrl: string | null
}

/** Keep only HTTPS Google-hosted profile photos. */
export function normalizeGooglePicture(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 2048) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:') return null
    const host = url.hostname.toLowerCase()
    if (host !== 'googleusercontent.com' && !host.endsWith('.googleusercontent.com')) {
      return null
    }
    return url.toString()
  } catch {
    return null
  }
}

function b64urlJson(part: string): unknown {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as unknown
}

export function googleAuthorizationUrl(
  config: GoogleOAuthConfig,
  state: string,
  challenge: string,
): string {
  const url = new URL(GOOGLE_AUTH)
  url.searchParams.set('client_id', config.clientId)
  url.searchParams.set('redirect_uri', config.redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)
  url.searchParams.set('prompt', 'select_account')
  url.searchParams.set('code_challenge', challenge)
  url.searchParams.set('code_challenge_method', 'S256')
  return url.toString()
}

const PKCE_VERIFIER = /^[A-Za-z0-9\-._~]{43,128}$/

export async function exchangeGoogleCode(
  config: GoogleOAuthConfig,
  code: string,
  verifier: string,
): Promise<string> {
  if (!PKCE_VERIFIER.test(verifier)) throw new Error('verifier')
  const body = new URLSearchParams({
    code,
    client_id: config.clientId,
    client_secret: config.clientSecret,
    redirect_uri: config.redirectUri,
    grant_type: 'authorization_code',
    code_verifier: verifier,
  })
  const res = await fetch(GOOGLE_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error('token_http')
  const parsed = TokenBody.safeParse(await res.json())
  if (!parsed.success) throw new Error('token_response')
  return parsed.data.id_token
}

export type VerifyGoogleIdTokenOptions = {
  /** Skip exp vs local clock — use right after authorization_code exchange. */
  trustFreshExchange?: boolean
  nowMs?: number
}

export async function verifyGoogleIdToken(
  idToken: string,
  audience: string,
  options: VerifyGoogleIdTokenOptions = {},
): Promise<GoogleClaims> {
  const { trustFreshExchange = false, nowMs = Date.now() } = options
  const parts = idToken.split('.')
  if (parts.length !== 3) throw new Error('id_token')
  const [h, p, s] = parts
  const header = JwtHeader.parse(b64urlJson(h))
  const jwksRes = await fetch(GOOGLE_JWKS, { signal: AbortSignal.timeout(10_000) })
  if (!jwksRes.ok) throw new Error('jwks')
  const jwks = JwksBody.parse(await jwksRes.json())
  const jwk = jwks.keys.find((k) => k['kid'] === header.kid)
  if (!jwk || jwk['kty'] !== 'RSA' || typeof jwk['n'] !== 'string' || typeof jwk['e'] !== 'string') {
    throw new Error('kid')
  }
  const key = createPublicKey({
    format: 'jwk',
    key: { kty: 'RSA', n: jwk['n'], e: jwk['e'] },
  })
  const verifier = createVerify('RSA-SHA256')
  verifier.update(`${h}.${p}`)
  verifier.end()
  if (!verifier.verify(key, s, 'base64url')) throw new Error('sig')
  const payload = JwtPayload.parse(b64urlJson(p))
  if (!ISSUERS.has(payload.iss)) throw new Error('iss')
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
  if (!audiences.includes(audience)) throw new Error('aud')
  if (!trustFreshExchange && payload.exp * 1000 < nowMs - SKEW_MS) throw new Error('exp')
  const displayName = payload.name?.trim().slice(0, 200) || null
  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    displayName,
    pictureUrl: normalizeGooglePicture(payload.picture),
  }
}

export function planGoogleAccount(
  bySub: { google_sub: string | null } | undefined,
  byEmail: { google_sub: string | null } | undefined,
  sub: string,
): 'use-sub' | 'link-email' | 'create' | 'conflict' {
  if (bySub) return 'use-sub'
  if (byEmail) {
    if (byEmail.google_sub && byEmail.google_sub !== sub) return 'conflict'
    return 'link-email'
  }
  return 'create'
}

export function statesMatch(left: string, right: string): boolean {
  if (left.length !== right.length || left.length < 32) return false
  return timingSafeEqual(Buffer.from(left), Buffer.from(right))
}