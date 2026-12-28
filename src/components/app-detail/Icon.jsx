const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

const filled = { fill: 'currentColor', stroke: 'none' }

const heart = 'M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20z'

const glyphs = {
  times: <path {...base} d="M6 6l12 12M18 6 6 18" />,
  star: (
    <path
      {...filled}
      d="M12 2.5l2.7 5.5 6 .9-4.4 4.3 1 6-5.3-2.8L6.7 19.2l1-6L3.3 8.9l6-.9L12 2.5z"
    />
  ),
  heart: <path {...base} d={heart} />,
  'heart-solid': <path {...filled} d={heart} />,
  'chevron-left': <path {...base} d="m15 6-6 6 6 6" />,
  'chevron-right': <path {...base} d="m9 6 6 6-6 6" />,
  'chevron-down': <path {...base} d="m6 9 6 6 6-6" />,
  'check-circle': (
    <>
      <circle {...base} cx="12" cy="12" r="9" />
      <path {...base} d="m8.5 12.5 2.5 2.5 4.5-5" />
    </>
  ),
  'external-link-alt': (
    <>
      <path {...base} d="M14 4h6v6M20 4 11 13" />
      <path {...base} d="M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" />
    </>
  ),
  share: (
    <>
      <circle {...base} cx="18" cy="5" r="2.5" />
      <circle {...base} cx="6" cy="12" r="2.5" />
      <circle {...base} cx="18" cy="19" r="2.5" />
      <path {...base} d="m8.2 13.2 7.6 4.1M15.8 6.7l-7.6 4.1" />
    </>
  ),
  link: (
    <>
      <path {...base} d="M9.5 14.5 7 17a3.5 3.5 0 0 1-5-5l2.5-2.5" />
      <path {...base} d="M14.5 9.5 17 7a3.5 3.5 0 0 1 5 5l-2.5 2.5" />
      <path {...base} d="m9 15 6-6" />
    </>
  ),
  whatsapp: (
    <path
      {...filled}
      d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3zm4.8 12.7c-.2.6-1.2 1.1-1.7 1.1-.4 0-.9.2-3-.8a9.5 9.5 0 0 1-3.5-3.4c-.4-.6-.8-1.4-.8-2.1 0-.7.4-1 .5-1.2.2-.2.4-.2.5-.2h.4c.1 0 .3 0 .4.3l.6 1.4c.1.2 0 .3 0 .4l-.3.4c-.1.1-.2.3-.1.5.1.2.5.8 1.1 1.3a6.6 6.6 0 0 0 1.9 1.1c.2.1.4 0 .5-.1l.5-.6c.1-.1.3-.1.5-.1l1.5.3c.2 0 .3.1.4.2.1.3.1 1-.1 1.5z"
    />
  ),
  'facebook-f': (
    <path
      {...filled}
      d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v6h3v-6h2.5l.5-3H13v-1c0-.6.4-1 1-1z"
    />
  ),
  'x-twitter': (
    <path
      {...filled}
      d="M4 4h4.4l3.7 5.1L16.8 4H20l-5.8 7.1L20.2 20h-4.4l-4-5.5L7.2 20H4l6.1-7.5L4 4z"
    />
  ),
}

export default function Icon({ name, style }) {
  return (
    <svg
      style={{
        width: '1em',
        height: '1em',
        display: 'inline-block',
        verticalAlign: '-0.125em',
        ...style,
      }}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {glyphs[name]}
    </svg>
  )
}
