import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { withAuthError } from '../auth/authErrors'
import { clearGooglePending, readGooglePending, statesMatch } from '../auth/googlePkce'
import { useSession } from '../context/SessionContext'

function oauthReturnPath(pending, fallback = '/products') {
  const path = pending?.nextPath || fallback
  if (path.startsWith('/')) return path
  return fallback
}

export default function AuthGoogle() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { refresh } = useSession()
  const [message, setMessage] = useState('Finishing sign-in…')

  useEffect(() => {
    let cancelled = false
    async function finish() {
      const pending = readGooglePending()
      const returnTo = oauthReturnPath(pending)

      const err = params.get('error')
      if (err) {
        const code = err === 'access_denied' ? 'google_denied' : 'google_network'
        navigate(withAuthError(returnTo, code), { replace: true })
        return
      }

      const code = params.get('code')
      const state = params.get('state')
      if (!code || !state || !pending || !statesMatch(pending.state, state)) {
        navigate(withAuthError(returnTo, 'google_state'), { replace: true })
        return
      }
      try {
        await api('/api/auth/google/callback', {
          method: 'POST',
          body: JSON.stringify({ code, verifier: pending.verifier }),
        })
        clearGooglePending()
        await refresh()
        if (!cancelled) navigate(returnTo, { replace: true })
      } catch {
        if (!cancelled) {
          setMessage('Sign-in failed.')
          navigate(withAuthError(returnTo, 'google_network'), { replace: true })
        }
      }
    }
    void finish()
    return () => {
      cancelled = true
    }
  }, [params, navigate, refresh])

  return (
    <section className="page-pad">
      <p role="status">{message}</p>
    </section>
  )
}