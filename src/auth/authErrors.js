export const AUTH_ERROR_MESSAGES = {
  google_off: 'Google sign-in is not configured on this environment yet.',
  google_denied: 'Sign-in was cancelled.',
  google_network: 'Network error during sign-in. Try again.',
  google_conflict: 'That email is linked to a different Google account.',
  google_state: 'Sign-in session expired. Try again.',
}

export function authErrorMessage(code) {
  if (!code) return ''
  return AUTH_ERROR_MESSAGES[code] || 'Sign-in failed.'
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
  const code = params.get(AUTH_ERROR_PARAM)
  if (!code) return { code: null, message: '' }
  return { code, message: authErrorMessage(code) }
}

export function stripAuthErrorFromSearch(params) {
  const next = new URLSearchParams(params)
  next.delete(AUTH_ERROR_PARAM)
  return next
}