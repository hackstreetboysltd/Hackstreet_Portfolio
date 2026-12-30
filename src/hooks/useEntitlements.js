import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSession } from '../context/SessionContext'

export function useEntitlements() {
  const { signedIn } = useSession()
  const [slugs, setSlugs] = useState(new Set())
  const [launchBySlug, setLaunchBySlug] = useState({})
  const [entitlements, setEntitlements] = useState([])
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    if (!signedIn) {
      setSlugs(new Set())
      setLaunchBySlug({})
      setEntitlements([])
      setLoading(false)
      return
    }
    try {
      const data = await api('/api/me/entitlements')
      const next = new Set()
      const launches = {}
      const rows = data.entitlements ?? []
      for (const row of rows) {
        next.add(row.slug)
        launches[row.slug] = row.launchUrl
      }
      setSlugs(next)
      setLaunchBySlug(launches)
      setEntitlements(rows)
    } catch {
      setSlugs(new Set())
      setLaunchBySlug({})
      setEntitlements([])
    } finally {
      setLoading(false)
    }
  }, [signedIn])

  useEffect(() => {
    setLoading(true)
    void reload()
  }, [reload])

  return {
    owns: (slug) => slugs.has(slug),
    launchUrl: (slug) => launchBySlug[slug],
    entitlements,
    reload,
    loading,
  }
}