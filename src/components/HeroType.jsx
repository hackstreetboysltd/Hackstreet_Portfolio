export function TypeLine({ text, shown, caret, className = '' }) {
  return (
    <span className={`type-line ${className}`.trim()}>
      <span className="type-line__ghost" aria-hidden="true">
        {text}
      </span>
      <span className="type-line__live" aria-hidden="true">
        {shown}
        {caret ? <span className="type-caret" /> : null}
      </span>
    </span>
  )
}
