import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from '../../context/SessionContext'

export default function AdminGuard({ children }) {
  const { user, loading } = useSession()
  const location = useLocation()

  if (loading) {
    return (
      <section className="page-pad">
        <p>Loading…</p>
      </section>
    )
  }

  if (!user) {
    return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname)}`} replace />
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