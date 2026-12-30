import { useCallback, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import AuthModal from './AuthModal'
import { useSession } from '../context/SessionContext'
import { isCatalogPath } from '../lib/catalogPaths'

export function useSignInGate() {
  const { signedIn, loading } = useSession()
  const navigate = useNavigate()
  const [pending, setPending] = useState(null)

  const close = useCallback(() => setPending(null), [])

  const go = useCallback(
    (to, { onBlocked } = {}) => {
      if (loading || !isCatalogPath(to)) {
        navigate(to)
        return
      }
      if (signedIn) {
        navigate(to)
        return
      }
      onBlocked?.()
      setPending(to)
    },
    [loading, navigate, signedIn],
  )

  const modal =
    pending && !signedIn ? (
      <AuthModal nextPath={pending} onBack={close} />
    ) : null

  return { go, modal, pending, close }
}

function useCatalogGateClick(to, onClick) {
  const { signedIn, loading } = useSession()
  const [pending, setPending] = useState(null)
  const target = typeof to === 'string' ? to : to?.pathname ?? ''

  const handleClick = (event) => {
    onClick?.(event)
    if (event.defaultPrevented) return
    if (loading || signedIn || !isCatalogPath(target)) return
    event.preventDefault()
    setPending(target)
  }

  const modal =
    pending && !signedIn ? (
      <AuthModal nextPath={pending} onBack={() => setPending(null)} />
    ) : null

  return { handleClick, modal }
}

/** Link that opens the sign-in modal before navigating to catalog routes when logged out. */
export default function SignInGateLink({ to, onClick, children, ...rest }) {
  const { handleClick, modal } = useCatalogGateClick(to, onClick)

  return (
    <>
      <Link to={to} onClick={handleClick} {...rest}>
        {children}
      </Link>
      {modal}
    </>
  )
}

export function SignInGateNavLink({ to, onClick, children, ...rest }) {
  const { handleClick, modal } = useCatalogGateClick(to, onClick)

  return (
    <>
      <NavLink to={to} onClick={handleClick} {...rest}>
        {children}
      </NavLink>
      {modal}
    </>
  )
}