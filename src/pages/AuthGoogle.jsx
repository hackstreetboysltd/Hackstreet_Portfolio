import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AuthSigningStub from '../components/AuthSigningStub'
import { googlePostErrorCode, oauthQueryErrorCode, withAuthError } from '../auth/authErrors'
import { clearGooglePending, readGooglePending, statesMatch } from '../auth/googlePkce'
import { useSession } from '../context/SessionContext'
import { api } from '../lib/api'

const completingKeys = new Set()

/** Test-only: OAuth completion keys persist across remounts in the same JS realm. */
export function resetOauthCompletingKeysForTests() {
  completingKeys.clear()
}

function oauthReturnPath(pending, fallback = '/products') {
  const path = pending?.nextPath || fallback
  if (path.startsWith('/')) return path
  return fallback
}

export default function AuthGoogle() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { refresh } = useSession()
  useEffect(() => {
    async function finish() {
      const pending = readGooglePending()
      const returnTo = oauthReturnPath(pending)

      const err = params.get('error')
      if (err) {
        const code = oauthQueryErrorCode(err)
        navigate(withAuthError(returnTo, code), { replace: true })
        return
      }

      const code = params.get('code')
      const state = params.get('state')
      if (!code || !state || !pending || !statesMatch(pending.state, state)) {
        navigate(withAuthError(returnTo, 'google_state'), { replace: true })
        return
      }

      const key = `${state}:${code.length}`
      if (completingKeys.has(key)) return
      completingKeys.add(key)

      try {
        const user = await api('/api/auth/google/callback', {
          method: 'POST',
          body: JSON.stringify({ code, verifier: pending.verifier }),
        })
        clearGooglePending()
        await refresh(user)
        navigate(returnTo, { replace: true })
      } catch (caught) {
        clearGooglePending()
        const codeErr = googlePostErrorCode(caught)
        navigate(withAuthError(returnTo, codeErr), { replace: true })
      }
    }
    void finish()
  }, [params, navigate, refresh])

  return <AuthSigningStub />
}