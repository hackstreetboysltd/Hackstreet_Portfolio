import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthModal from '../components/AuthModal'
import AuthSigningStub from '../components/AuthSigningStub'
import { authErrorMessage, stripAuthErrorFromSearch } from '../auth/authErrors'
import { useSession } from '../context/SessionContext'

function useAuthErrorFromSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [authError, setAuthError] = useState('')
  const authErrorCode = searchParams.get('auth_error')

  useEffect(() => {
    if (!authErrorCode) return
    setAuthError(authErrorMessage(authErrorCode))
    setSearchParams(stripAuthErrorFromSearch(searchParams), { replace: true })
  }, [authErrorCode, searchParams, setSearchParams])

  return authError
}

export default function CatalogSignInGate() {
  const { signedIn, loading } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const authError = useAuthErrorFromSearch()
  const nextPath = `${location.pathname}${location.search}`

  const leave = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  if (loading) {
    return <AuthSigningStub status="Loading…" />
  }

  if (!signedIn) {
    return (
      <>
        <div className="catalog-gate-shell is-auth-locked" inert>
          <Outlet />
        </div>
        <AuthModal nextPath={nextPath} error={authError} onBack={leave} />
      </>
    )
  }

  return <Outlet />
}