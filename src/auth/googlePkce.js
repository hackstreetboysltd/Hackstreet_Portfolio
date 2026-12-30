const PENDING_KEY = 'hackstreet.oauth'

function b64url(bytes) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomBytes(n) {
  const bytes = new Uint8Array(n)
  crypto.getRandomValues(bytes)
  return bytes
}

export async function s256Challenge(verifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return b64url(new Uint8Array(digest))
}

export async function newPkce() {
  const verifier = b64url(randomBytes(32))
  const state = Array.from(randomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('')
  return { state, verifier, challenge: await s256Challenge(verifier) }
}

export function googleAuthorizationUrl({ clientId, redirectUri, state, challenge }) {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)
  url.searchParams.set('prompt', 'select_account')
  url.searchParams.set('code_challenge', challenge)
  url.searchParams.set('code_challenge_method', 'S256')
  return url.toString()
}

export function storeGooglePending(pending) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch {
    /* ignore */
  }
}

export function readGooglePending() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? 'null')
    if (!raw || typeof raw.state !== 'string' || typeof raw.verifier !== 'string') return null
    return raw
  } catch {
    return null
  }
}

export function clearGooglePending() {
  try {
    sessionStorage.removeItem(PENDING_KEY)
  } catch {
    /* ignore */
  }
}

/** True when the URL still carries an OAuth code handoff (boot /me must wait). */
export function hasOauthHandoffParams(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search)
  return Boolean(params.get('code') && params.get('state'))
}

export function statesMatch(left, right) {
  if (left.length !== right.length || left.length < 32) return false
  let diff = 0
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i)
  }
  return diff === 0
}