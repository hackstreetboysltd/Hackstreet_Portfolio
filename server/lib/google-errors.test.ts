import { describe, expect, it } from 'vitest'
import {
  googleCallbackErrorCode,
  googleCallbackHandoff,
  googleProviderErrorCode,
} from './google-errors.js'

describe('googleProviderErrorCode', () => {
  it('maps access_denied to google_denied', () => {
    expect(googleProviderErrorCode('access_denied')).toBe('google_denied')
  })

  it('maps other provider errors to generic google', () => {
    expect(googleProviderErrorCode('invalid_request')).toBe('google')
  })
})

describe('googleCallbackErrorCode', () => {
  it('maps token fetch failures to google_network', () => {
    expect(googleCallbackErrorCode(new Error('token_http'))).toBe('google_network')
    expect(googleCallbackErrorCode(new Error('jwks'))).toBe('google_network')
  })

  it('maps clock skew to google_clock', () => {
    expect(googleCallbackErrorCode(new Error('clock_skew'))).toBe('google_clock')
  })
})

describe('googleCallbackHandoff', () => {
  const origin = 'http://127.0.0.1:5173'

  it('maps provider cancel to allowlisted error on /auth/google', () => {
    const url = new URL(googleCallbackHandoff({ error: 'access_denied' }, origin))
    expect(url.pathname).toBe('/auth/google')
    expect(url.searchParams.get('error')).toBe('google_denied')
  })

  it('forwards a well-formed code to the SPA', () => {
    const url = new URL(
      googleCallbackHandoff({ code: 'auth-code-value', state: 's'.repeat(64) }, origin),
    )
    expect(url.searchParams.get('code')).toBe('auth-code-value')
    expect(url.searchParams.get('state')).toBe('s'.repeat(64))
  })

  it('rejects missing state as google_state', () => {
    const url = new URL(googleCallbackHandoff({ code: 'auth-code-value' }, origin))
    expect(url.searchParams.get('error')).toBe('google_state')
    expect(url.searchParams.get('code')).toBeNull()
  })
})