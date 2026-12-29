import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { suites as staticSuites } from '../data/suites'

function staticToApiShape(suite) {
  return {
    slug: suite.slug,
    name: suite.name,
    aliases: suite.aliases ?? [],
    logo: suite.logo,
    cardHue: suite.cardHue ?? [],
    job: suite.job,
    description: suite.description,
    audience: suite.audience,
    sector: suite.sector,
    does: suite.does ?? [],
    featured: Boolean(suite.featured),
    image: suite.image,
    alt: suite.alt,
    cardImage: suite.cardImage,
    cardAlt: suite.cardAlt,
    priceKsh: null,
    launchUrl: null,
    published: true,
  }
}

export function useApps() {
  const [apps, setApps] = useState(staticSuites.map(staticToApiShape))
  const [loading, setLoading] = useState(true)
  const [fromApi, setFromApi] = useState(false)

  const reload = useCallback(async () => {
    try {
      const data = await api('/api/apps')
      if (data?.apps?.length) {
        setApps(data.apps)
        setFromApi(true)
      }
    } catch {
      setApps(staticSuites.map(staticToApiShape))
      setFromApi(false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return { apps, loading, fromApi, reload }
}

export function useApp(slug) {
  const { apps, loading } = useApps()
  const app = apps.find((item) => item.slug === slug) ?? null
  return { app, loading }
}