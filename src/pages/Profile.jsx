import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../context/SessionContext'
import { useEntitlements } from '../hooks/useEntitlements'
import { useQuotes } from '../hooks/useQuotes'
import { formatKsh } from '../lib/api'
import './profile/profile.css'

const QUOTE_STATUS = { quotation_sent: 'Quotation sent' }

function displayInitial(user) {
  const label = user?.displayName || user?.email || 'U'
  return label.charAt(0).toUpperCase()
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
}

function QuoteRow({ quote, status }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const meta = [quote.answers?.companyName, quote.reference, formatDate(quote.issuedAt)]

  async function download() {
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
        <span className="app-table__name">{quote.serviceTitle}</span>
        <span className="app-table__meta">{formatKsh(quote.totalMin)} – {formatKsh(quote.totalMax)}</span>
        <span className="app-table__meta">{meta.filter(Boolean).join(' · ')}</span>
      </td>
      <td className="app-table__status">
        <span className="app-status app-status--quoted">{QUOTE_STATUS[status] || status}</span>
      </td>
      <td className="app-table__actions">
        <button
          type="button"
          className="text-link"
          disabled={busy}
          aria-label={busy ? undefined : `Download PDF for ${quote.serviceTitle}`}
          onClick={() => void download()}
        >
          {busy ? 'Preparing PDF…' : 'Download PDF'}
        </button>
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
  const hasApps = entitlements.length > 0 || quotes.length > 0

  async function signOut() {
    await logout()
    navigate('/')
  }

  return (
    <section className="profile-page page-panel">
      <div className="profile-container">
        <div className="profile-layout">
          <aside className="profile-sidebar">
            <div className="avatar-container">
              <div className="pulse-ring" aria-hidden="true" />
              <div className="pulse-ring" aria-hidden="true" />
              <div className="avatar-circle" aria-hidden="true">
                {displayInitial(user)}
              </div>
            </div>
            <h1 className="profile-display-name">{displayName}</h1>
            <p className="profile-display-email">{user?.email}</p>
            <div className="profile-security-actions">
              <button type="button" className="btn-secondary" onClick={() => void signOut()}>
                Sign out
              </button>
            </div>
          </aside>

          <div className="profile-content-column">
            <div className="profile-tabs-header" role="tablist" aria-label="Profile sections">
              <button
                type="button"
                role="tab"
                id="profile-tab-apps"
                aria-selected="true"
                aria-controls="profile-panel-apps"
                className="profile-tab-btn active"
              >
                Apps
              </button>
            </div>

            <main className="profile-main">
              <div
                className="profile-tab-content"
                role="tabpanel"
                id="profile-panel-apps"
                aria-labelledby="profile-tab-apps"
              >
                <h2 className="section-title">Your software</h2>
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
                            <QuoteRow key={row.id} quote={row.quote} status={row.status} />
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
                      <>
                        <p className="profile-empty">
                          Apps you buy or request a quotation for will appear here.
                        </p>
                        <div className="profile-empty-actions">
                          <Link className="btn btn--outline" to="/products">
                            Browse products
                          </Link>
                        </div>
                      </>
                    ) : null}
                  </>
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </section>
  )
}
