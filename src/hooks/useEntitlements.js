import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSession } from '../context/SessionContext'

export function useEntitlements() {
  const { signedIn } = useSession()
  const [slugs, setSlugs] = useState(new Set())
  const [launchBySlug, setLaunchBySlug] = useState({})
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    if (!signedIn) {
      setSlugs(new Set())
      setLaunchBySlug({})
      setLoading(false)
      return
    }
    try {
      const data = await api('/api/me/entitlements')
      const next = new Set()
      const launches = {}
      for (const row of data.entitlements ?? []) {
        next.add(row.slug)
        launches[row.slug] = row.launchUrl
      }
      setSlugs(next)
      setLaunchBySlug(launches)
    } catch {
      setSlugs(new Set())
      setLaunchBySlug({})
    } finally {
      setLoading(false)
    }
  }, [signedIn])

  useEffect(() => {
    setLoading(true)
    void reload()
  }, [reload])

  return { owns: (slug) => slugs.has(slug), launchUrl: (slug) => launchBySlug[slug], reload, loading }
}