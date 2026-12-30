import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'

const empty = {
  slug: '',
  name: '',
  brandName: '',
  aliases: '',
  logo: '',
  cardHue: '',
  job: '',
  description: '',
  audience: '',
  sector: 'Finance',
  does: '',
  featured: false,
  image: '',
  alt: '',
  cardImage: '',
  cardAlt: '',
  priceKsh: '',
  launchUrl: '',
  published: true,
}

function linesToList(text) {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

function listToLines(list) {
  return (list ?? []).join('\n')
}

function payloadFromForm(form) {
  return {
    slug: form.slug.trim(),
    name: form.name.trim(),
    brandName: form.brandName.trim(),
    aliases: linesToList(form.aliases),
    logo: form.logo.trim(),
    cardHue: form.cardHue
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    job: form.job.trim(),
    description: form.description.trim(),
    audience: form.audience.trim(),
    sector: form.sector.trim(),
    does: linesToList(form.does),
    featured: form.featured,
    image: form.image.trim(),
    alt: form.alt.trim(),
    cardImage: form.cardImage.trim(),
    cardAlt: form.cardAlt.trim(),
    priceKsh: form.priceKsh === '' ? null : Number(form.priceKsh),
    launchUrl: form.launchUrl.trim() || null,
    published: form.published,
  }
}

export default function AppEditor() {
  const { id } = useParams()
  const isNew = id === 'new'
  const navigate = useNavigate()
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (isNew) return
    api(`/api/admin/apps/${id}`)
      .then((data) => {
        const app = data.app
        setForm({
          slug: app.slug,
          name: app.name,
          brandName: app.brandName ?? '',
          aliases: listToLines(app.aliases),
          logo: app.logo,
          cardHue: (app.cardHue ?? []).join(', '),
          job: app.job,
          description: app.description,
          audience: app.audience,
          sector: app.sector,
          does: listToLines(app.does),
          featured: app.featured,
          image: app.image,
          alt: app.alt,
          cardImage: app.cardImage,
          cardAlt: app.cardAlt,
          priceKsh: app.priceKsh ?? '',
          launchUrl: app.launchUrl ?? '',
          published: app.published,
        })
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load app.'))
  }, [id, isNew])

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const body = payloadFromForm(form)
      if (isNew) {
        const created = await api('/api/admin/apps', { method: 'POST', body: JSON.stringify(body) })
        navigate(`/admin/apps/${created.app.id}`, { replace: true })
      } else {
        await api(`/api/admin/apps/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setBusy(false)
    }
  }

  async function onDelete() {
    if (isNew || !window.confirm('Delete this app?')) return
    setBusy(true)
    try {
      await api(`/api/admin/apps/${id}`, { method: 'DELETE' })
      navigate('/admin/apps')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.')
      setBusy(false)
    }
  }

  return (
    <div className="admin-panel">
      <p>
        <Link to="/admin/apps">← Apps</Link>
      </p>
      <h2>{isNew ? 'New app' : form.name || 'Edit app'}</h2>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <form className="admin-form" onSubmit={onSubmit}>
        <label>
          Slug
          <input value={form.slug} onChange={(e) => update('slug', e.target.value)} required />
        </label>
        <label>
          Display name
          <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </label>
        <label>
          Official product name (checkout)
          <input value={form.brandName} onChange={(e) => update('brandName', e.target.value)} placeholder="Hackstreet …" />
        </label>
        <label>
          Aliases (one per line)
          <textarea value={form.aliases} onChange={(e) => update('aliases', e.target.value)} rows={2} />
        </label>
        <label>
          Job line
          <input value={form.job} onChange={(e) => update('job', e.target.value)} />
        </label>
        <label>
          Description
          <textarea value={form.description} onChange={(e) => update('description', e.target.value)} rows={4} />
        </label>
        <label>
          Audience
          <input value={form.audience} onChange={(e) => update('audience', e.target.value)} />
        </label>
        <label>
          Sector
          <input value={form.sector} onChange={(e) => update('sector', e.target.value)} />
        </label>
        <label>
          Does (one per line)
          <textarea value={form.does} onChange={(e) => update('does', e.target.value)} rows={4} />
        </label>
        <label>
          Logo URL
          <input value={form.logo} onChange={(e) => update('logo', e.target.value)} />
        </label>
        <label>
          Card hues (comma-separated)
          <input value={form.cardHue} onChange={(e) => update('cardHue', e.target.value)} />
        </label>
        <label>
          Hero image
          <input value={form.image} onChange={(e) => update('image', e.target.value)} />
        </label>
        <label>
          Hero alt
          <input value={form.alt} onChange={(e) => update('alt', e.target.value)} />
        </label>
        <label>
          Card image
          <input value={form.cardImage} onChange={(e) => update('cardImage', e.target.value)} />
        </label>
        <label>
          Card alt
          <input value={form.cardAlt} onChange={(e) => update('cardAlt', e.target.value)} />
        </label>
        <label>
          Price (KES, min 10 for checkout)
          <input
            type="number"
            min="10"
            value={form.priceKsh}
            onChange={(e) => update('priceKsh', e.target.value)}
          />
        </label>
        <label>
          Launch URL
          <input value={form.launchUrl} onChange={(e) => update('launchUrl', e.target.value)} placeholder="https://" />
        </label>
        <label className="admin-check">
          <input type="checkbox" checked={form.featured} onChange={(e) => update('featured', e.target.checked)} />
          Featured
        </label>
        <label className="admin-check">
          <input type="checkbox" checked={form.published} onChange={(e) => update('published', e.target.checked)} />
          Published
        </label>
        <div className="admin-form__actions">
          <button type="submit" className="btn btn--gold" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          {!isNew ? (
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={onDelete}>
              Delete
            </button>
          ) : null}
        </div>
      </form>
    </div>
  )
}