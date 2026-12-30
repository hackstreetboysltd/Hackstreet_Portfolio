import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { getSuite, suites as staticSuites } from '../data/suites'

/** Catalog copy lives in suites.js; API supplies pricing and launch URLs. */
function mergeWithStaticCatalog(app) {
  const base = getSuite(app.slug)
  if (!base) return app
  return {
    ...app,
    name: base.name,
    brandName: base.brandName ?? app.brandName ?? '',
    aliases: base.aliases ?? app.aliases ?? [],
    logo: base.logo ?? app.logo,
    cardHue: base.cardHue ?? app.cardHue,
    job: base.job ?? app.job,
    description: base.description ?? app.description,
    audience: base.audience ?? app.audience,
    sector: base.sector ?? app.sector,
    does: base.does ?? app.does,
    featured: base.featured ?? app.featured,
    image: base.image ?? app.image,
    alt: base.alt ?? app.alt,
    cardImage: base.cardImage ?? app.cardImage,
    cardAlt: base.cardAlt ?? app.cardAlt,
  }
}

function staticToApiShape(suite) {
  return {
    slug: suite.slug,
    name: suite.name,
    brandName: suite.brandName ?? '',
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
        setApps(data.apps.map(mergeWithStaticCatalog))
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