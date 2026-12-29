import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { clearGooglePending, readGooglePending, statesMatch } from '../auth/googlePkce'
import { useSession } from '../context/SessionContext'

export default function AuthGoogle() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { refresh } = useSession()
  const [message, setMessage] = useState('Finishing sign-in…')

  useEffect(() => {
    let cancelled = false
    async function finish() {
      const err = params.get('error')
      if (err) {
        navigate(`/auth?error=${encodeURIComponent(err)}`, { replace: true })
        return
      }
      const code = params.get('code')
      const state = params.get('state')
      const pending = readGooglePending()
      if (!code || !state || !pending || !statesMatch(pending.state, state)) {
        navigate('/auth?error=google_state', { replace: true })
        return
      }
      try {
        await api('/api/auth/google/callback', {
          method: 'POST',
          body: JSON.stringify({ code, verifier: pending.verifier }),
        })
        clearGooglePending()
        await refresh()
        if (!cancelled) navigate(pending.nextPath || '/products', { replace: true })
      } catch {
        if (!cancelled) {
          setMessage('Sign-in failed.')
          navigate('/auth?error=google_network', { replace: true })
        }
      }
    }
    void finish()
    return () => {
      cancelled = true
    }
  }, [params, navigate, refresh])

  return (
    <section className="page-pad auth-gate">
      <p role="status">{message}</p>
    </section>
  )
}