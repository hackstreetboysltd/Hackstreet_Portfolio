import { Link } from 'react-router-dom'
import PhotoStage from '../components/PhotoStage'
import useNearestChapter from '../lib/useNearestChapter'
import { suites } from '../data/suites'

export default function Products() {
  const active = useNearestChapter('[data-suite-step]')
  const images = suites.map((suite) => ({ src: suite.image, alt: suite.alt }))

  return (
    <>
      <PhotoStage images={images} active={active} />
      <section className="page-panel products-stage">
        <header className="page-panel__intro">
          <p className="label">Digital suites</p>
          <h1>Software named by the work it does.</h1>
          <p>
            Open a suite to see who it serves, then send a buy request. We reply from the
            company inbox.
          </p>
        </header>
        <div className="suite-list">
          {suites.map((suite, index) => (
            <Link
              key={suite.slug}
              className={`suite-row${index === active ? ' is-active' : ''}`}
              to={`/products/${suite.slug}`}
              data-suite-step
            >
              <span className="suite-row__media">
                <img src={suite.image} alt={suite.alt} />
              </span>
              <span className="suite-row__copy">
                <p className="label">{suite.audience}</p>
                <h2>{suite.name}</h2>
                <p>{suite.job}</p>
                <span className="product-card__go">Open suite ↗</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
