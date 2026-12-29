import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CatalogSearch from '../components/CatalogSearch'
import PhotoStage from '../components/PhotoStage'
import { getSector, sectorPhotos } from '../data/suites'
import { matchesQuery } from '../lib/catalogSearch'
import { useApps } from '../hooks/useApps'

export default function Sector() {
  const { sector: sectorSlug } = useParams()
  const sector = getSector(sectorSlug)
  const { apps: catalog } = useApps()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const apps = useMemo(() => {
    if (!sector) return []
    return catalog.filter((suite) => suite.sector === sector && matchesQuery(suite, query))
  }, [query, sector, catalog])

  if (!sector) {
    return (
      <section className="page-panel">
        <h1>That sector is not in the catalog.</h1>
        <Link className="text-link" to="/products">
          Back to sectors
        </Link>
      </section>
    )
  }

  const images = (apps.length ? apps : sectorPhotos(sector)).map((item) =>
    item.image ? { src: item.image, alt: item.alt } : item,
  )
  const stageIndex = apps.length ? Math.min(active, apps.length - 1) : 0

  return (
    <>
      <PhotoStage images={images} active={stageIndex} />
      <section className="page-panel products-stage sector-stage">
        <div className="catalog">
          <CatalogSearch
            value={query}
            onChange={(next) => {
              setQuery(next)
              setActive(0)
            }}
            label={`Search ${sector.toLowerCase()}`}
          />
          {apps.length ? (
            <div className="app-grid">
              {apps.map((suite, index) => (
                <Link
                  key={suite.slug}
                  className={`app-card${index === stageIndex ? ' is-active' : ''}`}
                  to={`/products/${suite.slug}`}
                  onPointerEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                >
                  <img className="app-logo" src={suite.logo} alt="" />
                  <span className="app-card__name">{suite.name}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="catalog-empty">
              <p>No software in this sector matches that search.</p>
              <button
                className="btn btn--outline"
                type="button"
                onClick={() => {
                  setQuery('')
                  setActive(0)
                }}
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
