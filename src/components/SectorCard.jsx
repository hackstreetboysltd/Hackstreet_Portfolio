import { Link } from 'react-router-dom'
import { sectorCover, sectorPath } from '../data/suites'

export default function SectorCard({ sector, items, active = false, heading: Heading = 'h2', ...handlers }) {
  return (
    <Link
      className={`sector-tile${active ? ' is-active' : ''}`}
      to={sectorPath(sector)}
      {...handlers}
    >
      <span className="sector-tile__pulse" aria-hidden="true" />
      <span className="sector-tile__pulse sector-tile__pulse--late" aria-hidden="true" />
      <div className="sector-tile__surface">
        <img className="sector-tile__cover" src={sectorCover(sector).src} alt="" />
        <div className="sector-tile__overlay" aria-hidden="true" />
        <div className="sector-tile__foot">
          <div className="sector-tile__info">
            <Heading className="sector-tile__name">{sector}</Heading>
          </div>
          <div className="sector-tile__apps">
            {items.map((suite) => (
              <span key={suite.slug} className="sector-tile__icon" title={suite.name}>
                <img src={suite.logo} alt={suite.name} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </Link>
  )
}
