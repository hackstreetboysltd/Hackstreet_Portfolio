import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../context/SessionContext'
import { useEntitlements } from '../hooks/useEntitlements'
import { useQuotes } from '../hooks/useQuotes'
import { getCustomService } from '../data/customServices'
import { formatKsh } from '../lib/api'
import './profile/profile.css'

const QUOTE_STATUS = { quotation_sent: 'Quotation sent', in_progress: 'In progress' }

function displayInitial(user) {
  const label = user?.displayName || user?.email || 'U'
  return label.charAt(0).toUpperCase()
}

function googleAvatarUrl(url) {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return null
    const host = parsed.hostname.toLowerCase()
    if (host !== 'googleusercontent.com' && !host.endsWith('.googleusercontent.com')) return null
    return url.replace(/=s\d+(-c)?$/, '=s256-c')
  } catch {
    return null
  }
}

function ProfileAvatar({ user }) {
  const src = googleAvatarUrl(user?.avatarUrl)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    setBroken(false)
  }, [src])

  return (
    <div className="avatar-container">
      <div className="pulse-ring" aria-hidden="true" />
      <div className="pulse-ring" aria-hidden="true" />
      <div className="avatar-circle" aria-hidden="true">
        {src && !broken ? (
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
          />
        ) : (
          displayInitial(user)
        )}
      </div>
    </div>
  )
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
}

function quoteServiceId(row) {
  return row.serviceId || row.quote?.serviceId || ''
}

function quoteTitle(row) {
  return row.quote?.serviceTitle || getCustomService(quoteServiceId(row))?.title || 'Custom software'
}

function QuoteRow({ row }) {
  const quote = row.quote
  const status = row.status
  const title = quoteTitle(row)
  const serviceId = quoteServiceId(row)
  const issued = Boolean(quote)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const meta = issued
    ? [quote.answers?.companyName, quote.reference, quote.issuedAt ? formatDate(quote.issuedAt) : '']
    : []

  async function download() {
    if (!quote) return
    setError('')
    setBusy(true)
    try {
      const { downloadQuotePdf } = await import('../lib/downloadQuotePdf')
      await downloadQuotePdf(quote)
    } catch {
      setError('Could not generate the PDF. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <tr>
      <td className="app-table__app">
        <span className="app-table__name">{title}</span>
        {issued ? (
          <>
            <span className="app-table__meta">{formatKsh(quote.totalMin)} – {formatKsh(quote.totalMax)}</span>
            <span className="app-table__meta">{meta.filter(Boolean).join(' · ')}</span>
          </>
        ) : null}
      </td>
      <td className="app-table__status">
        <span className={`app-status ${issued ? 'app-status--quoted' : 'app-status--progress'}`}>
          {QUOTE_STATUS[status] || status}
        </span>
      </td>
      <td className="app-table__actions">
        {issued ? (
          <>
            <button
              type="button"
              className="text-link"
              disabled={busy}
              aria-label={busy ? undefined : `Download PDF for ${title}`}
              onClick={() => void download()}
            >
              {busy ? 'Preparing PDF…' : 'Download PDF'}
            </button>
            {' · '}
          </>
        ) : null}
        <Link className="text-link" to={`/products?quote=${encodeURIComponent(serviceId)}`}>
          Continue
        </Link>
        {error ? (
          <span className="app-table__error" role="alert">
            {error}
          </span>
        ) : null}
      </td>
    </tr>
  )
}

export default function Profile() {
  const { user, logout } = useSession()
  const { entitlements, loading: entitlementsLoading } = useEntitlements()
  const { quotes, loading: quotesLoading, failed: quotesFailed, reload: reloadQuotes } = useQuotes()
  const navigate = useNavigate()

  const displayName = user?.displayName || user?.email || 'Account'
  const loading = entitlementsLoading || quotesLoading
  const appCount = entitlements.length + quotes.length
  const hasApps = appCount > 0

  async function signOut() {
    await logout()
    navigate('/')
  }

  return (
    <section className="profile-page page-panel">
      <div className="profile-container">
        <div className="profile-layout">
          <aside className="profile-sidebar">
            <ProfileAvatar user={user} />
            <h1 className="profile-display-name">{displayName}</h1>
            <p className="profile-display-email">{user?.email}</p>
            <div className="profile-security-actions">
              <button type="button" className="btn-secondary" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
          </aside>

          <section className="profile-main" aria-labelledby="profile-software-title">
            <header className="profile-main__header">
              <h2 className="section-title" id="profile-software-title">
                Your software
              </h2>
              {!loading && hasApps ? (
                <span className="profile-count">
                  {appCount} {appCount === 1 ? 'app' : 'apps'}
                </span>
              ) : null}
            </header>

            <div className="profile-main__body" data-nested-scroll>
              {loading ? (
                <p className="profile-empty">Loading your apps…</p>
              ) : (
                <>
                  {hasApps ? (
                    <table className="app-table">
                      <thead>
                        <tr>
                          <th scope="col">App</th>
                          <th scope="col">Status</th>
                          <th scope="col">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entitlements.map((row) => (
                          <tr key={row.slug}>
                            <td className="app-table__app">
                              <span className="app-table__name">{row.name}</span>
                            </td>
                            <td className="app-table__status">
                              <span className="app-status app-status--owned">Purchased</span>
                            </td>
                            <td className="app-table__actions">
                              <Link className="text-link" to={`/products/${row.slug}`}>
                                View
                              </Link>
                              {row.launchUrl ? (
                                <>
                                  {' · '}
                                  <a
                                    className="text-link"
                                    href={row.launchUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    Open
                                  </a>
                                </>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                        {quotes.map((row) => (
                          <QuoteRow key={row.id} row={row} />
                        ))}
                      </tbody>
                    </table>
                  ) : null}

                  {quotesFailed ? (
                    <div className="profile-load-error">
                      <p className="profile-empty" role="alert">
                        We could not load your quotations.
                      </p>
                      <div className="profile-empty-actions">
                        <button
                          type="button"
                          className="btn btn--outline"
                          onClick={() => void reloadQuotes()}
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {!hasApps && !quotesFailed ? (
                    <div className="profile-empty-state">
                      <p className="profile-empty">
                        Apps you buy or request a quotation for will appear here.
                      </p>
                      <div className="profile-empty-actions">
                        <Link className="btn btn--outline" to="/products">
                          Browse products
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}
