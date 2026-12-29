import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/** If Vercel serves the SPA on /api/auth/google/callback, forward to /auth/google. */
export default function ApiGoogleCallback() {
  const { search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    navigate(`/auth/google${search}`, { replace: true })
  }, [navigate, search])

  return (
    <section className="page-pad">
      <p role="status">Finishing sign-in…</p>
    </section>
  )
}