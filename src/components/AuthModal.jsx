import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { beginGoogleSignIn } from '../auth/beginGoogleSignIn'
import { getLenis } from '../lib/motion'

function GoogleMark() {
  return (
    <svg className="auth-modal-google-icon" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 10-2 13.5-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c1.1-3.2 1.1-6.6 0-9.8H24v-8h18c.9 2.9.9 6.1 0 9.8z"
      />
    </svg>
  )
}

export default function AuthModal({ nextPath, onBack, onClose, error: externalError = '' }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const lenis = getLenis()
    lenis?.stop()
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (onClose) onClose()
        else if (onBack) onBack()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lenis?.start()
    }
  }, [onBack, onClose])

  const displayError = error || externalError

  async function onGoogle() {
    setError('')
    setBusy(true)
    try {
      await beginGoogleSignIn({ nextPath })
    } catch (err) {
      setBusy(false)
      setError(err instanceof Error ? err.message : 'Could not start Google sign-in.')
    }
  }

  const sheet = (
    <div
      className="auth-modal-overlay"
      role="presentation"
      onClick={onBack}
      data-lenis-prevent
    >
      <div
        className="auth-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h1 id="auth-modal-title">Sign in</h1>
        {displayError ? (
          <p className="form-error" role="alert">
            {displayError}
          </p>
        ) : null}
        <button type="button" className="auth-modal-google-btn" disabled={busy} onClick={onGoogle}>
          <GoogleMark />
          <span>{busy ? 'Redirecting…' : 'Continue with Google'}</span>
        </button>
        <button type="button" className="auth-modal-back" onClick={onBack} disabled={busy}>
          Back
        </button>
      </div>
    </div>
  )

  return createPortal(sheet, document.body)
}