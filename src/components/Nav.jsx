import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { SignInGateNavLink } from './SignInGateLink'
import { getSector, getSuite } from '../data/suites'
import { getLenis, prefersReducedMotion } from '../lib/motion'
import { useSession } from '../context/SessionContext'

const links = [
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About' },
]

const COMPACT_QUERY = '(max-width: 599px)'
const CLOSE_MS = 250

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
    </svg>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0.25 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M6 20v-1.5c0-3 2.7-5.5 6-5.5s6 2.5 6 5.5V20" />
    </svg>
  )
}

function useCompactNav() {
  const [compact, setCompact] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(COMPACT_QUERY).matches,
  )

  useEffect(() => {
    const media = window.matchMedia(COMPACT_QUERY)
    const onChange = () => setCompact(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return compact
}

function placeLabel(pathname) {
  if (pathname === '/') return 'Hackstreet'
  if (pathname === '/products') return 'Products'
  if (pathname === '/about') return 'About'
  if (pathname === '/profile') return 'Profile'
  if (pathname === '/collaborate') return 'Collaborate'

  const sectorMatch = pathname.match(/^\/products\/sector\/([^/]+)$/)
  if (sectorMatch) return getSector(sectorMatch[1]) || 'Products'

  const suiteMatch = pathname.match(/^\/products\/([^/]+)$/)
  if (suiteMatch) return getSuite(suiteMatch[1])?.name || 'Products'

  return 'Hackstreet'
}

function focusablesIn(root) {
  if (!root) return []
  return [...root.querySelectorAll('a[href], button:not([disabled])')].filter(
    (node) => !node.hasAttribute('inert') && node.tabIndex !== -1 && node.getClientRects().length > 0,
  )
}

export default function Nav() {
  const { user, signedIn } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [shell, setShell] = useState(null)
  const [chip, setChip] = useState({ x: 0, w: 0, ready: false })
  const location = useLocation()
  const compactNav = useCompactNav()
  const reduceMotion = prefersReducedMotion()
  const pillRef = useRef(null)
  const barRef = useRef(null)
  const sheetRef = useRef(null)
  const linksRef = useRef(null)
  const menuBtnRef = useRef(null)
  const closeTimer = useRef(0)
  const place = placeLabel(location.pathname)
  const onHome = location.pathname === '/'

  const closeMenu = useCallback(() => {
    setMenuOpen((open) => {
      if (!open) return open
      setClosing(true)
      window.clearTimeout(closeTimer.current)
      closeTimer.current = window.setTimeout(
        () => setClosing(false),
        reduceMotion ? 0 : CLOSE_MS,
      )
      return false
    })
  }, [reduceMotion])

  const measureShell = useCallback(() => {
    if (!compactNav) {
      setShell(null)
      return
    }

    const pill = pillRef.current
    const bar = barRef.current
    const sheet = sheetRef.current
    if (!pill || !bar) return

    const styles = getComputedStyle(pill)
    const padX = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight)
    const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom)
    const compactWidth = Math.ceil(bar.scrollWidth + padX)
    const compactHeight = Math.ceil(bar.offsetHeight + padY)

    if (!menuOpen) {
      setShell({
        width: compactWidth,
        height: compactHeight,
        radius: compactHeight / 2,
      })
      return
    }

    // 1.7rem of side gutter and a 22rem cap, matching .nav__pill in App.css.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const maxWidth = Math.min(window.innerWidth - 1.7 * rem, 22 * rem)
    const sheetHeight = sheet ? Math.ceil(sheet.scrollHeight) : 0
    setShell({
      width: Math.max(compactWidth, maxWidth),
      height: compactHeight + sheetHeight,
      radius: 1.375 * rem,
    })
  }, [closing, compactNav, menuOpen])

  const measureChip = useCallback(() => {
    const nav = linksRef.current
    const active = nav?.querySelector('a.is-active')
    if (!nav || !active || compactNav) {
      setChip((current) => ({ ...current, ready: false }))
      return
    }

    const navBox = nav.getBoundingClientRect()
    const activeBox = active.getBoundingClientRect()
    setChip({
      x: activeBox.left - navBox.left,
      w: activeBox.width,
      ready: true,
    })
  }, [compactNav])

  useEffect(() => {
    closeMenu()
  }, [closeMenu, location.pathname])

  useEffect(() => {
    if (!compactNav) closeMenu()
  }, [closeMenu, compactNav])

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    const main = document.getElementById('main-content')
    const footer = document.querySelector('.footer')
    const lenis = getLenis()

    if (menuOpen) {
      main?.setAttribute('inert', '')
      footer?.setAttribute('inert', '')
      lenis?.stop()
    } else {
      main?.removeAttribute('inert')
      footer?.removeAttribute('inert')
      lenis?.start()
    }

    return () => {
      document.body.classList.remove('menu-open')
      main?.removeAttribute('inert')
      footer?.removeAttribute('inert')
      lenis?.start()
    }
  }, [menuOpen])

  useLayoutEffect(() => {
    measureShell()
    measureChip()
  }, [measureChip, measureShell, menuOpen, place, closing, location.pathname])

  useEffect(() => {
    const onResize = () => {
      measureShell()
      measureChip()
    }
    window.addEventListener('resize', onResize)
    const observer = new ResizeObserver(onResize)
    if (barRef.current) observer.observe(barRef.current)
    if (sheetRef.current) observer.observe(sheetRef.current)
    if (linksRef.current) observer.observe(linksRef.current)
    return () => {
      window.removeEventListener('resize', onResize)
      observer.disconnect()
    }
  }, [measureChip, measureShell])

  useEffect(() => {
    if (!menuOpen) return undefined

    const button = menuBtnRef.current
    const sheet = sheetRef.current
    const firstLink = sheet?.querySelector('a')
    firstLink?.focus()

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu()
        button?.focus()
        return
      }

      if (event.key !== 'Tab') return

      const items = focusablesIn(pillRef.current)
      if (!items.length) return

      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [closeMenu, menuOpen])

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  const pillStyle =
    compactNav && shell
      ? {
          width: `${shell.width}px`,
          height: `${shell.height}px`,
          borderRadius: `${shell.radius}px`,
        }
      : undefined

  return (
    <>
      {menuOpen ? (
        <button
          type="button"
          className="nav__scrim"
          aria-label="Close menu"
          onClick={() => {
            closeMenu()
            menuBtnRef.current?.focus()
          }}
        />
      ) : null}

      <header className="nav">
        <div
          ref={pillRef}
          className={`nav__pill${menuOpen ? ' is-open' : ''}${closing ? ' is-closing' : ''}`}
          style={pillStyle}
        >
          <div className="nav__bar" ref={barRef}>
            <div className={`nav__brand${onHome ? ' is-home' : ''}`}>
              {onHome ? null : (
                <Link className="nav__home" to="/" onClick={closeMenu} aria-label="Home">
                  <HomeIcon />
                </Link>
              )}
              <Link
                className="nav__name nav__name--brand"
                to="/"
                onClick={closeMenu}
                aria-label="Hackstreet Boys home"
              >
                Hackstreet
              </Link>
              <span className="nav__name nav__name--place">{place}</span>
            </div>

            <nav className="nav__links" aria-label="Primary" ref={linksRef}>
              <span
                className={`nav__chip${chip.ready ? ' is-ready' : ''}`}
                aria-hidden="true"
                style={{
                  width: `${chip.w}px`,
                  transform: `translateX(${chip.x}px)`,
                }}
              />
              {links.map((link) => {
                const Comp = link.to === '/products' ? SignInGateNavLink : NavLink
                return (
                  <Comp
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) => (isActive ? 'is-active' : undefined)}
                  >
                    {link.label}
                  </Comp>
                )
              })}
            </nav>

            <button
              ref={menuBtnRef}
              type="button"
              className="nav__menu-btn"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => {
                if (menuOpen) {
                  closeMenu()
                  return
                }
                setClosing(false)
                setMenuOpen(true)
              }}
            >
              <span className={menuOpen ? 'is-open' : undefined} />
            </button>
          </div>

          <div
            id="mobile-menu"
            ref={sheetRef}
            className="nav__sheet"
            aria-hidden={!menuOpen}
            inert={!menuOpen ? true : undefined}
          >
            <nav className="nav__sheet-nav" aria-label="Mobile">
              {links.map((link) => {
                const Comp = link.to === '/products' ? SignInGateNavLink : NavLink
                return (
                  <Comp
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) => (isActive ? 'is-active' : undefined)}
                    onClick={closeMenu}
                  >
                    {link.label}
                  </Comp>
                )
              })}
            </nav>
          </div>
        </div>

        {signedIn && !menuOpen ? (
          <Link
            className="nav__pill nav__pill--user"
            to="/profile"
            aria-label={`Profile, ${user.displayName || user.email}`}
            onClick={closeMenu}
          >
            <span className="nav__home" aria-hidden="true">
              <UserIcon />
            </span>
          </Link>
        ) : null}
      </header>
    </>
  )
}
