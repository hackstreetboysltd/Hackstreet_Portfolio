import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CatalogSearch from '../components/CatalogSearch'
import PhotoStage from '../components/PhotoStage'
import SectorCard from '../components/SectorCard'
import CustomServiceList from '../components/quote/CustomServiceList'
import QuoteWizard from '../components/quote/QuoteWizard'
import { customServices, getCustomService } from '../data/customServices'
import { sectorPhotos, sectors } from '../data/suites'
import { matchesQuery } from '../lib/catalogSearch'
import { useApps } from '../hooks/useApps'
import { useQuotes } from '../hooks/useQuotes'

const TABS = [
  { id: 'custom', label: 'Custom software' },
  { id: 'shelf', label: 'Off-the-shelf' },
]

const customStageImages = customServices.map((service) => ({
  src: service.image,
  alt: service.imageAlt,
}))

function quoteForService(quotes, serviceId) {
  return quotes.find((row) => row.serviceId === serviceId || row.quote?.serviceId === serviceId)
}

export default function Products() {
  const { apps: suites } = useApps()
  const { quotes, loading: quotesLoading, failed: quotesFailed } = useQuotes()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState('custom')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [quoteServiceId, setQuoteServiceId] = useState(null)
  const requestedQuote = searchParams.get('quote')

  useEffect(() => {
    if (requestedQuote && getCustomService(requestedQuote)) {
      setTab('custom')
      setQuoteServiceId(requestedQuote)
    }
  }, [requestedQuote])

  const closeQuote = useCallback(() => {
    setQuoteServiceId(null)
    if (!searchParams.has('quote')) return
    const next = new URLSearchParams(searchParams)
    next.delete('quote')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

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
  const savedQuote = quoteServiceId ? quoteForService(quotes, quoteServiceId) : null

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

      {quoteServiceId && !quotesLoading ? (
        <QuoteWizard
          key={quoteServiceId}
          serviceId={quoteServiceId}
          initialProgress={savedQuote?.progress ?? null}
          initialQuote={savedQuote?.quote ?? null}
          quoteStatus={savedQuote?.status ?? ''}
          persist={!quotesFailed}
          onClose={closeQuote}
        />
      ) : null}
    </>
  )
}
