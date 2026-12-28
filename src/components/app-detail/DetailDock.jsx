import { Link } from 'react-router-dom'
import { sectorPath } from '../../data/suites'

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const icons = {
  house: (
    <>
      <path {...stroke} d="M3 10.5 12 3l9 7.5" />
      <path {...stroke} d="M5 10v10h14V10" />
    </>
  ),
  grid: (
    <>
      <rect {...stroke} x="3" y="3" width="8" height="8" rx="1" />
      <rect {...stroke} x="13" y="3" width="8" height="8" rx="1" />
      <rect {...stroke} x="3" y="13" width="8" height="8" rx="1" />
      <rect {...stroke} x="13" y="13" width="8" height="8" rx="1" />
    </>
  ),
  layers: (
    <>
      <path {...stroke} d="M12 3 3 8l9 5 9-5-9-5Z" />
      <path {...stroke} d="M3 12l9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  about: (
    <>
      <circle {...stroke} cx="12" cy="12" r="9" />
      <circle {...stroke} cx="12" cy="10" r="3" />
      <path {...stroke} d="M6.5 18.5a6 6 0 0 1 11 0" />
    </>
  ),
  chat: (
    <>
      <path
        {...stroke}
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8A2.5 2.5 0 0 1 17.5 16H11l-4.5 3.6V16H6.5A2.5 2.5 0 0 1 4 13.5z"
      />
      <circle fill="currentColor" cx="8.5" cy="10" r="1.15" />
      <circle fill="currentColor" cx="12" cy="10" r="1.15" />
      <circle fill="currentColor" cx="15.5" cy="10" r="1.15" />
    </>
  ),
}

export default function DetailDock({ sector }) {
  const items = [
    { to: '/', label: 'Home', icon: 'house' },
    { to: '/products', label: 'Products', icon: 'grid' },
    { to: sectorPath(sector), label: sector, icon: 'layers' },
    { to: '/about', label: 'About', icon: 'about' },
    { to: '/collaborate', label: 'Collaborate', icon: 'chat' },
  ]

  return (
    <div className="dynamic-island-dock marketplace-island-dock" role="navigation" aria-label="Primary">
      {items.map((item) => (
        <Link key={item.to} to={item.to} className="dock-item" aria-label={item.label}>
          <svg width="1.15em" height="1.15em" viewBox="0 0 24 24" aria-hidden="true">
            {icons[item.icon]}
          </svg>
          <span className="dock-label">{item.label}</span>
        </Link>
      ))}
    </div>
  )
}
