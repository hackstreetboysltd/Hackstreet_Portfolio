export default function SuccessCheck() {
  return (
    <svg className="success-check" viewBox="0 0 64 64" aria-hidden="true">
      <circle className="success-check__ring" cx="32" cy="32" r="31" />
      <g className="success-check__badge">
        <circle className="success-check__disc" cx="32" cy="32" r="32" />
        <path className="success-check__mark" d="M20 33l8 8 16-17" pathLength="1" />
      </g>
    </svg>
  )
}
