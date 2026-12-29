import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import AuthModal from '../../components/AuthModal'
import { authErrorMessage, stripAuthErrorFromSearch } from '../../auth/authErrors'
import { useSession } from '../../context/SessionContext'

export default function AdminGuard({ children }) {
  const { user, loading } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [authError, setAuthError] = useState('')
  const authErrorCode = searchParams.get('auth_error')

  useEffect(() => {
    if (!authErrorCode) return
    setAuthError(authErrorMessage(authErrorCode))
    setSearchParams(stripAuthErrorFromSearch(searchParams), { replace: true })
  }, [authErrorCode, searchParams, setSearchParams])

  if (loading) {
    return (
      <section className="page-pad">
        <p>Loading…</p>
      </section>
    )
  }

  if (!user) {
    return (
      <>
        <section className="page-pad admin-shell is-auth-locked">
          <p className="admin-hint">Sign in with a staff Google account to manage apps and payments.</p>
        </section>
        <AuthModal
          nextPath={location.pathname}
          error={authError}
          onBack={() => navigate('/products')}
        />
      </>
    )
  }

  if (!user.isStaff) {
    return (
      <section className="page-pad">
        <h1>Staff only</h1>
        <p>Your account does not have admin access.</p>
      </section>
    )
  }

  return children
}