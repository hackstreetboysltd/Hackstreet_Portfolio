import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatKsh } from '../../lib/api'

export default function AppsList() {
  const [apps, setApps] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api('/api/admin/apps')
      .then((data) => setApps(data.apps ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load apps.'))
  }, [])

  return (
    <div className="admin-panel">
      <div className="admin-panel__bar">
        <h2>Apps</h2>
        <Link className="btn btn--gold" to="/admin/apps/new">
          New app
        </Link>
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <ul className="admin-list">
        {apps.map((app) => (
          <li key={app.id}>
            <Link to={`/admin/apps/${app.id}`}>
              <strong>{app.name}</strong>
              <span>{formatKsh(app.priceKsh)}</span>
              <span>{app.published ? 'Published' : 'Draft'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}