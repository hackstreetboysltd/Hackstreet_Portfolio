import SignInGateLink from './SignInGateLink'
import { sectorCover, sectorPath } from '../data/suites'

export default function SectorCard({ sector, items, active = false, heading: Heading = 'h2', ...handlers }) {
  return (
    <SignInGateLink
      className={`sector-tile${active ? ' is-active' : ''}`}
      to={sectorPath(sector)}
      {...handlers}
    >
      <div className="sector-tile__surface">
        <span className="sector-tile__pulse" aria-hidden="true" />
        <span className="sector-tile__pulse sector-tile__pulse--late" aria-hidden="true" />
        <div className="sector-tile__frame">
          <img className="sector-tile__cover" src={sectorCover(sector).src} alt="" />
          <div className="sector-tile__overlay" aria-hidden="true" />
          <div className="sector-tile__foot">
            <div className="sector-tile__apps">
              {items.map((suite) => (
                <span key={suite.slug} className="sector-tile__icon" title={suite.name}>
                  <img src={suite.logo} alt={suite.name} />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="sector-tile__caption">
        <Heading className="sector-tile__name">{sector}</Heading>
      </div>
    </SignInGateLink>
  )
}
