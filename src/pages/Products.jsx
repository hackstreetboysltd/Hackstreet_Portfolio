import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PhotoStage from '../components/PhotoStage'
import { sectorCover, sectorPath, sectorPhotos, sectors, suites } from '../data/suites'
import { matchesQuery } from '../lib/catalogSearch'
import { prefersReducedMotion } from '../lib/motion'

function shiftTile(event) {
  if (prefersReducedMotion()) return
  const rect = event.currentTarget.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
  const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
  event.currentTarget.style.setProperty('--px', x.toFixed(3))
  event.currentTarget.style.setProperty('--py', y.toFixed(3))
}

function resetTile(event) {
  event.currentTarget.style.setProperty('--px', '0')
  event.currentTarget.style.setProperty('--py', '0')
}

export default function Products() {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const groups = useMemo(() => {
    const matched = suites.filter((suite) => matchesQuery(suite, query))
    return sectors
      .map((sector) => ({
        sector,
        items: matched.filter((suite) => suite.sector === sector),
        photos: sectorPhotos(sector),
        cover: sectorCover(sector),
      }))
      .filter((group) => group.items.length)
  }, [query])

  const images = (groups.length ? groups : [{ photos: sectorPhotos(sectors[0]) }]).map(
    (group) => group.photos[0],
  )
  const stageIndex = groups.length ? Math.min(active, groups.length - 1) : 0

  return (
    <>
      <PhotoStage images={images} active={stageIndex} />
      <section className="page-panel products-stage">
        <header className="page-panel__intro">
          <p className="label">Digital software</p>
          <h1>Software named by the work it does.</h1>
          <p>
            Open a sector to see the software in it, then send a buy request. We reply from
            the company inbox.
          </p>
        </header>
        <div className="catalog">
          <label className="catalog-search">
            <span className="label">Find software</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              placeholder="Search by name, work, sector, or any keyword"
              autoComplete="off"
            />
          </label>
          {groups.length ? (
            <div className="sector-grid">
              {groups.map((group, index) => (
                <Link
                  key={group.sector}
                  className={`sector-tile${index === stageIndex ? ' is-active' : ''}`}
                  to={sectorPath(group.sector)}
                  onPointerEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onPointerMove={shiftTile}
                  onPointerLeave={resetTile}
                >
                  <span className="sector-tile__stack" aria-hidden="true">
                    <span className="sector-tile__photo sector-tile__photo--0">
                      <img src={group.cover.src} alt="" />
                    </span>
                  </span>
                  <span className="sector-tile__shade" />
                  <span className="sector-tile__frame" aria-hidden="true" />
                  <span className="sector-tile__copy">
                    <span className="label">
                      {group.items.length} {group.items.length === 1 ? 'app' : 'apps'}
                    </span>
                    <h2>{group.sector}</h2>
                    <span className="product-card__go">Open sector ↗</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="catalog-empty">
              <p>No software matches that search.</p>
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
