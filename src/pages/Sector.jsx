import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PhotoStage from '../components/PhotoStage'
import { getSector, sectorPhotos, suitesInSector } from '../data/suites'
import { matchesQuery } from '../lib/catalogSearch'

export default function Sector() {
  const { sector: sectorSlug } = useParams()
  const sector = getSector(sectorSlug)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const apps = useMemo(() => {
    if (!sector) return []
    return suitesInSector(sector).filter((suite) => matchesQuery(suite, query))
  }, [query, sector])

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
        <header className="page-panel__intro">
          <h1>{sector}</h1>
        </header>
        <div className="catalog">
          <label className="catalog-search">
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              placeholder={`Search ${sector.toLowerCase()}`}
              aria-label={`Search ${sector.toLowerCase()}`}
              autoComplete="off"
            />
          </label>
          {apps.length ? (
            <div className="app-grid">
              {apps.map((suite, index) => (
                <Link
                  key={suite.slug}
                  className={`app-card${index === stageIndex ? ' is-active' : ''}`}
                  to={`/products/${suite.slug}`}
                  aria-label={suite.name}
                  style={{
                    '--hue-a': suite.cardHue[0],
                    '--hue-b': suite.cardHue[1],
                  }}
                  onPointerEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                >
                  <img className="app-logo" src={suite.logo} alt="" />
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
