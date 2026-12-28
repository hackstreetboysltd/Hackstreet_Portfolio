import { useMemo, useState } from 'react'
import PhotoStage from '../components/PhotoStage'
import SectorCard from '../components/SectorCard'
import { sectorPhotos, sectors, suites } from '../data/suites'
import { matchesQuery } from '../lib/catalogSearch'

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
      <section className="page-panel products-stage sectors-stage">
        <header className="page-panel__intro">
          <p className="label">Digital softwares</p>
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
              placeholder="Search by name, work, sector, or any keyword"
              aria-label="Find software"
              autoComplete="off"
            />
          </label>
          {groups.length ? (
            <div className="sector-grid">
              {groups.map((group, index) => (
                <SectorCard
                  key={group.sector}
                  sector={group.sector}
                  items={group.items}
                  active={index === stageIndex}
                  onPointerEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                />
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
