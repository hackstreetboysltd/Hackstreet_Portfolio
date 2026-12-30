import { ApiError } from '../lib/api'

export const AUTH_ERROR_CODES = [
  'google',
  'google_off',
  'google_denied',
  'google_state',
  'google_conflict',
  'google_network',
  'google_session',
  'google_clock',
]

export const AUTH_ERROR_MESSAGES = {
  google: 'Google sign-in did not complete. Try again.',
  google_off: 'Google sign-in is not configured on this environment yet.',
  google_denied: 'Sign-in was cancelled.',
  google_network:
    'Network error during sign-in. Check your connection or pause VPN, then try again.',
  google_conflict: 'That email is linked to a different Google account.',
  google_state: 'Sign-in session expired. Try again.',
  google_session:
    'Signed in, but this browser did not keep the session. Allow cookies and try again.',
  google_clock: 'Sign-in timed out. Try again in a moment.',
}

export function authErrorMessage(code) {
  if (!code) return ''
  return AUTH_ERROR_MESSAGES[code] || AUTH_ERROR_MESSAGES.google
}

export function parseAuthErrorCode(raw) {
  if (!raw) return null
  return AUTH_ERROR_CODES.includes(raw) ? raw : null
}

const AUTH_ERROR_PARAM = 'auth_error'

export function withAuthError(path, code) {
  const base = path.split('?')[0] || '/products'
  const params = new URLSearchParams(path.includes('?') ? path.split('?')[1] : '')
  if (code) params.set(AUTH_ERROR_PARAM, code)
  else params.delete(AUTH_ERROR_PARAM)
  const q = params.toString()
  return q ? `${base}?${q}` : base
}

export function readAuthErrorFromSearch(params) {
  const code = parseAuthErrorCode(params.get(AUTH_ERROR_PARAM))
  if (!code) return { code: null, message: '' }
  return { code, message: authErrorMessage(code) }
}

export function stripAuthErrorFromSearch(params) {
  const next = new URLSearchParams(params)
  next.delete(AUTH_ERROR_PARAM)
  return next
}

/** Maps provider `error` from GET `/auth/google` redirect. */
export function oauthQueryErrorCode(raw) {
  if (!raw) return null
  if (raw === 'access_denied') return 'google_denied'
  const parsed = parseAuthErrorCode(raw)
  if (parsed) return parsed
  return 'google'
}

/** Maps a failed POST `/api/auth/google/callback` to an allowlisted code. */
export function googlePostErrorCode(err) {
  if (err instanceof ApiError && err.code) {
    const parsed = parseAuthErrorCode(err.code)
    if (parsed) return parsed
  }
  if (err instanceof ApiError) {
    if (err.status === 409) return 'google_conflict'
    if (err.status === 502) return 'google_network'
    if (err.status === 503) return 'google_off'
    return 'google'
  }
  return 'google_network'
}