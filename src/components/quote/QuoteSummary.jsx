import { formatKsh } from '../../lib/api'

/** @param {{ quote: import('../../lib/quoteCalculator').buildQuote extends (...args: any) => infer R ? R : never }} props */
export default function QuoteSummary({ quote }) {
  return (
    <div className="quote-summary">
      <p className="quote-summary__label">Preliminary estimate</p>
      <p className="quote-summary__range">
        {formatKsh(quote.totalMin)} – {formatKsh(quote.totalMax)}
      </p>
      <p className="quote-summary__meta">
        Reference <strong>{quote.reference}</strong> · Valid {quote.validityDays} days
      </p>
      <ul className="quote-summary__lines">
        {quote.lineItems.map((item) => (
          <li key={item.label}>
            <span>
              {item.label}
              {item.options?.length ? (
                <small className="quote-summary__options">{item.options.join(', ')}</small>
              ) : null}
            </span>
            <span>
              {formatKsh(item.min)} – {formatKsh(item.max)}
            </span>
          </li>
        ))}
      </ul>
      <p className="quote-summary__note">
        Indicative only. We confirm scope and pricing after a short discovery call.
      </p>
    </div>
  )
}