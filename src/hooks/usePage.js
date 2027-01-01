import { useEffect, useState } from 'react'

export const PAGES = ['/', '/expertise', '/work', '/reviews', '/about', '/contact']

const HASH_PAGES = {
  top: '/',
  expertise: '/expertise',
  work: '/work',
  reviews: '/reviews',
  about: '/about',
  contact: '/contact',
}

export function normalizePath(pathname) {
  const trimmed = pathname.replace(/\/+$/, '') || '/'
  return PAGES.includes(trimmed) ? trimmed : '/'
}

function hashPage() {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return HASH_PAGES[hash] || null
}

function pathFromLocation() {
  return hashPage() || normalizePath(window.location.pathname)
}

function cleanHashUrl() {
  const next = hashPage()
  if (!next) return null
  window.history.replaceState({}, '', next)
  return next
}

export function usePage() {
  const [path, setPath] = useState(() =>
    typeof window === 'undefined' ? '/' : pathFromLocation(),
  )

  useEffect(() => {
    const sync = () => {
      const migrated = cleanHashUrl()
      setPath(migrated || pathFromLocation())
    }
    sync()
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])

  const navigate = (to) => {
    const next = normalizePath(to)
    if (next !== window.location.pathname || window.location.hash) {
      window.history.pushState({}, '', next)
    }
    setPath(next)
    window.scrollTo(0, 0)
  }

  return [path, navigate]
}
