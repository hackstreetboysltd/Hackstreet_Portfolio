/** Codes safe to put on `/auth/google?error=`. Never echo Google's raw `error`. */
export const GOOGLE_LOGIN_ERRORS = [
  'google',
  'google_off',
  'google_denied',
  'google_state',
  'google_conflict',
  'google_network',
  'google_session',
  'google_clock',
] as const

export type GoogleLoginError = (typeof GOOGLE_LOGIN_ERRORS)[number]

export function googleProviderErrorCode(providerError: string): GoogleLoginError {
  if (providerError === 'access_denied') return 'google_denied'
  return 'google'
}

export function googleCallbackErrorCode(err: unknown): GoogleLoginError {
  const msg = err instanceof Error ? err.message : ''
  if (msg === 'token_http' || msg === 'token_response' || msg === 'jwks' || msg === 'kid') {
    return 'google_network'
  }
  if (msg === 'exp' || msg === 'clock_skew') return 'google_clock'
  if (msg === 'id_token' || msg === 'sig' || msg === 'iss' || msg === 'aud' || msg === 'verifier') {
    return 'google'
  }
  return 'google_network'
}

export function googleJsonStatus(code: GoogleLoginError): number {
  if (code === 'google_conflict') return 409
  if (code === 'google_network') return 502
  if (code === 'google_off') return 503
  if (code === 'google_clock') return 400
  return 400
}

/**
 * Turns Google's GET callback into same-origin `/auth/google` handoff.
 */
export function googleCallbackHandoff(
  query: Record<string, string | undefined>,
  publicAppUrl: string,
): string {
  const login = new URL('/auth/google', publicAppUrl)
  if (query.error) {
    login.searchParams.set('error', googleProviderErrorCode(query.error))
    return login.toString()
  }
  const code = query.code ?? ''
  const state = query.state ?? ''
  if (
    code.length < 8 ||
    code.length > 8192 ||
    state.length < 32 ||
    state.length > 256
  ) {
    login.searchParams.set('error', 'google_state')
    return login.toString()
  }
  login.searchParams.set('code', code)
  login.searchParams.set('state', state)
  return login.toString()
}