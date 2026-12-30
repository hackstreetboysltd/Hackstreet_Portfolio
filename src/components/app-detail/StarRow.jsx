import { useState } from 'react'
import Icon from './Icon'

export default function StarRow({ value, interactive, onSelect, size, className }) {
  const clamped = Math.max(0, Math.min(5, Number(value) || 0))
  const [hover, setHover] = useState(0)
  const rootStyle = size ? { fontSize: size } : undefined

  if (interactive && onSelect) {
    const display = hover || Math.round(clamped)
    return (
      <div
        className={['stars', 'star-row-interactive', className].filter(Boolean).join(' ')}
        style={{
          display: 'inline-flex',
          gap: '0.25rem',
          ...(rootStyle || { fontSize: 'var(--text-subtitle)' }),
        }}
        onMouseLeave={() => setHover(0)}
        role="group"
        aria-label="Rate this app"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onMouseEnter={() => setHover(n)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => onSelect(n)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color:
                n <= display
                  ? 'var(--star-filled, #f1c40f)'
                  : 'var(--star-empty, rgba(255,255,255,0.28))',
              fontSize: size || '1em',
              lineHeight: 1,
              transition: 'color 0.12s ease, transform 0.12s ease',
              transform: hover === n ? 'scale(1.12)' : undefined,
            }}
          >
            <Icon name="star" />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div
      className={['star-rating-visual', className].filter(Boolean).join(' ')}
      style={rootStyle}
      role="img"
      aria-label={`${clamped.toFixed(1)} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, clamped - i))
        return (
          <span key={i} className="star-rating-slot">
            <Icon name="star" />
            {fill > 0 ? (
              <span className="star-rating-fill" aria-hidden="true" style={{ width: `${fill * 100}%` }}>
                <Icon name="star" />
              </span>
            ) : null}
          </span>
        )
      })}
    </div>
  )
}
