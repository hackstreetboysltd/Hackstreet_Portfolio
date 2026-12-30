import { Navigate, useSearchParams } from 'react-router-dom'
import AuthSigningStub from '../components/AuthSigningStub'
import { withAuthError } from '../auth/authErrors'
import { useSession } from '../context/SessionContext'

/** Legacy `/auth?next=...` → real destination; OAuth errors preserved via auth_error query. */
export default function Auth() {
  const [params] = useSearchParams()
  const { signedIn, loading } = useSession()
  const next = params.get('next') || '/products'
  const rawError = params.get('error')
  const legacyCode =
    rawError === 'access_denied'
      ? 'google_denied'
      : rawError && rawError.startsWith('google_')
        ? rawError
        : rawError
          ? 'google_network'
          : null

  const destination = legacyCode ? withAuthError(next, legacyCode) : next

  if (loading) {
    return <AuthSigningStub status="Loading…" />
  }

  if (signedIn && !legacyCode) {
    return <Navigate to={next} replace />
  }

  if (next.startsWith('/admin')) {
    return <Navigate to={destination} replace />
  }

  if (next.startsWith('/products')) {
    return <Navigate to={destination} replace />
  }

  return <Navigate to={legacyCode ? withAuthError('/products', legacyCode) : '/products'} replace />
}