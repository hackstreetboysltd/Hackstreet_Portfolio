import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { beginGoogleSignIn } from '../auth/beginGoogleSignIn'
import { useSession } from '../context/SessionContext'

const MESSAGES = {
  google_off: 'Google sign-in is not configured on this environment yet.',
  google_denied: 'Sign-in was cancelled.',
  google_network: 'Network error during sign-in. Try again.',
  google_conflict: 'That email is linked to a different Google account.',
}

export default function Auth() {
  const [params] = useSearchParams()
  const next = params.get('next') || '/products'
  const { signedIn, loading } = useSession()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loading && signedIn) navigate(next, { replace: true })
  }, [loading, signedIn, navigate, next])

  const errorCode = params.get('error')
  const displayError = error || (errorCode ? MESSAGES[errorCode] || 'Sign-in failed.' : '')

  async function onGoogle() {
    setError('')
    setBusy(true)
    try {
      await beginGoogleSignIn({ nextPath: next })
    } catch (err) {
      setBusy(false)
      setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
    }
  }

  return (
    <section className="page-pad auth-gate">
      <div className="auth-gate__card">
        <h1>Continue with Google</h1>
        <p className="auth-gate__lead">
          Sign in so we can use your name and email for app purchases and show Launch when you own an
          app.
        </p>
        {displayError ? (
          <p className="form-error" role="alert">
            {displayError}
          </p>
        ) : null}
        <button type="button" className="btn btn--gold auth-gate__google" disabled={busy} onClick={onGoogle}>
          {busy ? 'Redirecting…' : 'Continue with Google'}
        </button>
        <p className="auth-gate__back">
          <Link to={next}>Back</Link>
        </p>
      </div>
    </section>
  )
}