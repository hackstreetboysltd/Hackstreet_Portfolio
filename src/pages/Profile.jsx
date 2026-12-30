import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../context/SessionContext'
import { useEntitlements } from '../hooks/useEntitlements'
import './profile/profile.css'

function displayInitial(user) {
  const label = user?.displayName || user?.email || 'U'
  return label.charAt(0).toUpperCase()
}

export default function Profile() {
  const { user, logout } = useSession()
  const { entitlements, loading } = useEntitlements()
  const navigate = useNavigate()
  const [tab, setTab] = useState('personal')

  const displayName = user?.displayName || user?.email || 'Account'

  async function signOut() {
    await logout()
    navigate('/')
  }

  return (
    <section className="profile-page page-panel">
      <div className="profile-container">
        <div className={`profile-layout profile-active-tab-${tab}`}>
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
              {[
                ['personal', 'Details'],
                ['apps', 'Apps'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className={`profile-tab-btn${tab === id ? ' active' : ''}`}
                  onClick={() => setTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <main className="profile-main">
              {tab === 'personal' ? (
                <div className="profile-tab-content" role="tabpanel">
                  <h2 className="section-title">Account details</h2>
                  <div className="form-grid profile-details-fields">
                    <div className="form-group">
                      <label htmlFor="prof-name">Name</label>
                      <p id="prof-name" className="form-value">
                        {user?.displayName || '—'}
                      </p>
                    </div>
                    <div className="form-group">
                      <label htmlFor="prof-email">Email</label>
                      <p id="prof-email" className="form-value">
                        {user?.email}
                      </p>
                    </div>
                  </div>
                  <p className="form-hint">Signed in with Google. Profile details are managed by your Google account.</p>
                </div>
              ) : (
                <div className="profile-tab-content" role="tabpanel">
                  <h2 className="section-title">Your software</h2>
                  {loading ? (
                    <p className="profile-empty">Loading your apps…</p>
                  ) : entitlements.length ? (
                    <table className="app-table">
                      <thead>
                        <tr>
                          <th scope="col">App</th>
                          <th scope="col">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entitlements.map((row) => (
                          <tr key={row.slug}>
                            <td>{row.name}</td>
                            <td>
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
                      </tbody>
                    </table>
                  ) : (
                    <>
                      <p className="profile-empty">You have not purchased any software yet.</p>
                      <div className="profile-empty-actions">
                        <Link className="btn btn--outline" to="/products">
                          Browse products
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </section>
  )
}