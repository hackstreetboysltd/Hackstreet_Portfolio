import { useMemo, useState } from 'react'
import CatalogSearch from '../components/CatalogSearch'
import PhotoStage from '../components/PhotoStage'
import RequestForm from '../components/RequestForm'
import SectorCard from '../components/SectorCard'
import { sectorPhotos, sectors } from '../data/suites'
import { sendCollabRequest } from '../lib/email'
import { matchesQuery } from '../lib/catalogSearch'
import { useApps } from '../hooks/useApps'

const TABS = [
  { id: 'custom', label: 'Custom software' },
  { id: 'shelf', label: 'Off-the-shelf' },
]

const customServices = ['Custom software', 'Product build', 'Rollout and support']

const customStageImage = {
  src: '/images/collaborate.jpg',
  alt: 'A laptop open on a table in an empty office lounge',
}

export default function Products() {
  const { apps: suites } = useApps()
  const [tab, setTab] = useState('custom')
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
  }, [query, suites])

  const shelfImages = (groups.length ? groups : [{ photos: sectorPhotos(sectors[0]) }]).map(
    (group) => group.photos[0],
  )
  const stageIndex = groups.length ? Math.min(active, groups.length - 1) : 0
  const stageImages = tab === 'custom' ? [customStageImage] : shelfImages
  const stageActive = tab === 'custom' ? 0 : stageIndex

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
              className="catalog-tabpanel collab-page catalog-custom"
            >
              <div>
                <h1>Build what your team needs.</h1>
                <p>
                  Tell us what you want built, rolled out, or supported. We read every request and
                  reply from the company inbox.
                </p>
              </div>
              <RequestForm
                submitLabel="Send request"
                busyLabel="Sending…"
                successLabel="Request sent."
                onSubmit={(values) =>
                  sendCollabRequest({
                    intent: 'A service we can build',
                    target: values.target,
                    name: values.name,
                    email: values.email,
                    message: values.message,
                  })
                }
                fields={[
                  {
                    name: 'target',
                    label: 'Service',
                    type: 'select',
                    options: customServices,
                  },
                  { name: 'name', label: 'Your name', autoComplete: 'name' },
                  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
                  { name: 'message', label: 'What should we know?', type: 'textarea' },
                ]}
              />
            </div>
          )}
        </div>
      </section>
    </>
  )
}