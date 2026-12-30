export default function CustomServiceRow({
  service,
  scaleWeeks,
  expanded,
  onToggle,
  onGetQuote,
  onPreview,
}) {
  const baseId = `service-${service.id}`
  const [from, to] = service.timelineWeeks

  return (
    <li
      className={`service-row${expanded ? ' is-open' : ''}`}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onPreview()
      }}
      onFocus={onPreview}
    >
      <div className="service-row__head">
        <span className="service-row__chevron" aria-hidden="true" />
        <h2 className="service-row__title">
          <button
            type="button"
            className="service-row__toggle"
            aria-expanded={expanded}
            aria-controls={`${baseId}-details`}
            aria-describedby={`${baseId}-summary ${baseId}-timeline`}
            onClick={onToggle}
          >
            {service.title}
          </button>
        </h2>
        <p className="service-row__summary" id={`${baseId}-summary`}>
          {service.summary}
        </p>
        <p className="service-row__timeline" id={`${baseId}-timeline`}>
          <span>{service.timelineHint}</span>
          <span
            className="service-row__scale"
            aria-hidden="true"
            style={{ '--from': `${(from / scaleWeeks) * 100}%`, '--to': `${(to / scaleWeeks) * 100}%` }}
          />
        </p>
        <button
          type="button"
          className="btn service-row__quote"
          aria-label={`Get quotation for ${service.title}`}
          onClick={onGetQuote}
        >
          Get quotation
        </button>
      </div>

      <div className="service-row__details" id={`${baseId}-details`} hidden={!expanded}>
        <div>
          <h3 className="service-row__details-heading">Included</h3>
          <ul className="service-row__items service-row__items--in">
            {service.includes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="service-row__details-heading">Not included</h3>
          <ul className="service-row__items service-row__items--out">
            {service.notIncluded.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}
