export default function Waves({ shift = { x: 0, y: 0 } }) {
  return (
    <>
      <svg
        className="landing__waves landing__waves--tl"
        viewBox="0 0 520 400"
        preserveAspectRatio="xMinYMin meet"
        aria-hidden="true"
        focusable="false"
        style={{ transform: `translate(${shift.x * 12}px, ${shift.y * 10}px)` }}
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
          <path d="M-40 225 C30 245 70 255 110 235 C155 210 175 165 210 140 C255 105 295 95 350 55 C395 25 440 -10 500 -40" />
          <path d="M-40 262 C40 282 90 290 135 268 C185 240 210 190 250 160 C300 120 345 110 405 65 C455 30 505 -10 575 -40" />
          <path d="M-40 298 C50 318 110 325 160 300 C215 270 245 215 290 180 C345 135 395 125 460 75 C515 35 570 -10 650 -40" />
        </g>
      </svg>
      <svg
        className="landing__waves landing__waves--br"
        viewBox="0 0 520 400"
        preserveAspectRatio="xMinYMin meet"
        aria-hidden="true"
        focusable="false"
        style={{
          transform: `rotate(180deg) translate(${shift.x * -10}px, ${shift.y * -8}px)`,
        }}
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
          <path d="M-40 225 C30 245 70 255 110 235 C155 210 175 165 210 140 C255 105 295 95 350 55 C395 25 440 -10 500 -40" />
          <path d="M-40 262 C40 282 90 290 135 268 C185 240 210 190 250 160 C300 120 345 110 405 65 C455 30 505 -10 575 -40" />
          <path d="M-40 298 C50 318 110 325 160 300 C215 270 245 215 290 180 C345 135 395 125 460 75 C515 35 570 -10 650 -40" />
        </g>
      </svg>
    </>
  )
}
