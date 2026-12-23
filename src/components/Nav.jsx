import { useEffect, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'

const links = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Products' },
  { to: '/about', label: 'About' },
]

function formatNairobiTime() {
  return new Date().toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
}

function useNairobiClock() {
  const [time, setTime] = useState(formatNairobiTime)

  useEffect(() => {
    const id = setInterval(() => setTime(formatNairobiTime()), 1000)
    return () => clearInterval(id)
  }, [])

  return time
}

function GridMark() {
  return (
    <span className="nav__mark" aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => (
        <span key={index} />
      ))}
    </span>
  )
}

export default function Nav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const time = useNairobiClock()
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <header className="nav">
        <div className="nav__pill">
          <Link className="nav__brand" to="/" onClick={closeMenu} aria-label="Hackstreet Boys home">
            <GridMark />
            <span className="nav__name">Hackstreet</span>
          </Link>

          <time className="nav__clock" dateTime={time}>
            {time}
          </time>

          <nav className="nav__links" aria-label="Primary">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) => (isActive ? 'is-active' : undefined)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <Link className="nav__cta" to="/collaborate" onClick={closeMenu}>
            Collaborate
          </Link>

          <button
            type="button"
            className="nav__menu-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className={menuOpen ? 'is-open' : undefined} />
          </button>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <nav className="mobile-menu__nav" aria-label="Mobile">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => (isActive ? 'is-active' : undefined)}
              onClick={closeMenu}
            >
              {link.label}
            </NavLink>
          ))}
          <Link className="btn btn--gold mobile-menu__cta" to="/collaborate" onClick={closeMenu}>
            Collaborate
            <span className="arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
        </nav>
      </div>
    </>
  )
}
