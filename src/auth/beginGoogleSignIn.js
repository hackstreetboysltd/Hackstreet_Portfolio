import { api } from '../lib/api'
import {
  googleAuthorizationUrl,
  newPkce,
  storeGooglePending,
} from './googlePkce'

export async function beginGoogleSignIn({ nextPath = '/' } = {}) {
  const cfg = await api('/api/auth/google')
  if (!cfg.enabled || !cfg.clientId || !cfg.redirectUri) {
    throw Object.assign(new Error('Google sign-in is not set up yet.'), { code: 'google_off' })
  }
  const pkce = await newPkce()
  storeGooglePending({ state: pkce.state, verifier: pkce.verifier, nextPath })
  window.location.assign(
    googleAuthorizationUrl({
      clientId: cfg.clientId,
      redirectUri: cfg.redirectUri,
      state: pkce.state,
      challenge: pkce.challenge,
    }),
  )
}