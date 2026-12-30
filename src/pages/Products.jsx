import { useCallback, useMemo, useState } from 'react'
import CatalogSearch from '../components/CatalogSearch'
import PhotoStage from '../components/PhotoStage'
import SectorCard from '../components/SectorCard'
import CustomServiceList from '../components/quote/CustomServiceList'
import QuoteWizard from '../components/quote/QuoteWizard'
import { customServices } from '../data/customServices'
import { sectorPhotos, sectors } from '../data/suites'
import { matchesQuery } from '../lib/catalogSearch'
import { useApps } from '../hooks/useApps'

const TABS = [
  { id: 'custom', label: 'Custom software' },
  { id: 'shelf', label: 'Off-the-shelf' },
]

const customStageImages = customServices.map((service) => ({
  src: service.image,
  alt: service.imageAlt,
}))

export default function Products() {
  const { apps: suites } = useApps()
  const [tab, setTab] = useState('custom')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [quoteServiceId, setQuoteServiceId] = useState(null)
  const closeQuote = useCallback(() => setQuoteServiceId(null), [])

  const groups = useMemo(() => {
    const matched = suites.filter((suite) => matchesQuery(suite, query))
    return sectors
      .map((sector) => ({
        sector,
        items: matched.filter((suite) => suite.sector === sector),
        photos: sectorPhotos(sector),
      }))
      .filter((group) => group.items.length)
  }, [query, suites])

  const shelfImages = (groups.length ? groups : [{ photos: sectorPhotos(sectors[0]) }]).map(
    (group) => group.photos[0],
  )
  const stageIndex = groups.length ? Math.min(active, groups.length - 1) : 0
  const stageImages = tab === 'custom' ? customStageImages : shelfImages
  const stageActive = tab === 'custom' ? active : stageIndex

  return (
    <>
      <PhotoStage images={stageImages} active={stageActive} />
      <section className="page-panel products-stage sectors-stage">
        <div className="catalog">
          <div className="catalog-tabs" role="tablist" aria-label="Product type">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`products-tab-${id}`}
                className={tab === id ? 'is-active' : undefined}
                aria-selected={tab === id}
                aria-controls={`products-panel-${id}`}
                onClick={() => {
                  setTab(id)
                  setQuery('')
                  setActive(0)
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'shelf' ? (
            <div
              id="products-panel-shelf"
              role="tabpanel"
              aria-labelledby="products-tab-shelf"
              className="catalog-tabpanel"
            >
              <CatalogSearch
                value={query}
                onChange={(next) => {
                  setQuery(next)
                  setActive(0)
                }}
                label="Find software"
              />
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
          ) : (
            <div
              id="products-panel-custom"
              role="tabpanel"
              aria-labelledby="products-tab-custom"
              className="catalog-tabpanel"
            >
              <CustomServiceList onGetQuote={setQuoteServiceId} onPreview={setActive} />
            </div>
          )}
        </div>
      </section>

      {quoteServiceId ? (
        <QuoteWizard serviceId={quoteServiceId} onClose={closeQuote} />
      ) : null}
    </>
  )
}