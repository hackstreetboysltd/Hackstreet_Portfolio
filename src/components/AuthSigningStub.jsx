import { createPortal } from 'react-dom'

const DEFAULT_STATUS = 'Signing you in…'

function HoldOrbit() {
  return (
    <div className="auth-hold__orbit" aria-hidden="true">
      <div className="auth-hold__ring auth-hold__ring--outer" />
      <div className="auth-hold__ring auth-hold__ring--mid" />
      <div className="auth-hold__ring auth-hold__ring--sweep" />
      <div className="auth-hold__core" />
      <span className="auth-hold__node auth-hold__node--a" />
      <span className="auth-hold__node auth-hold__node--b" />
      <span className="auth-hold__node auth-hold__node--c" />
    </div>
  )
}

/**
 * Full-viewport hold screen (OAuth, loading gates, 404).
 * @param {object} props
 * @param {string} [props.status]
 * @param {string} [props.eyebrow] — small label above title (e.g. 404)
 * @param {string} [props.title]
 * @param {string} [props.lede]
 * @param {React.ReactNode} [props.footer]
 */
export default function AuthSigningStub({
  status = DEFAULT_STATUS,
  eyebrow,
  stamp,
  title,
  lede,
  footer,
}) {
  const label = eyebrow || stamp
  const rich = Boolean(title)
  const headingId = 'auth-signing-title'

  const shell = (
    <div className={`auth-signing${rich ? '' : ' auth-signing--solo'}`}
      data-lenis-prevent={rich || undefined}>
      <article
        className={`auth-hold${rich ? ' auth-hold--rich' : ' auth-hold--solo'}`}
        aria-labelledby={headingId}
      >
        <HoldOrbit />
        <div className="auth-hold__copy">
          {label ? <p className="auth-hold__eyebrow">{label}</p> : null}
          {rich ? (
            <>
              <h1 id={headingId}>{title}</h1>
              {lede ? <p className="auth-hold__lede">{lede}</p> : null}
              <p className="auth-hold__status" role="status">
                {status}
              </p>
            </>
          ) : (
            <p id={headingId} className="auth-hold__status" role="status">
              {status}
            </p>
          )}
          {footer ? <div className="auth-hold__footer">{footer}</div> : null}
        </div>
      </article>
    </div>
  )

  if (typeof document === 'undefined') return shell
  return createPortal(shell, document.body)
}

export { DEFAULT_STATUS as AUTH_SIGNING_STATUS }