import { useState } from 'react'

export default function RequestForm({
  fields,
  submitLabel,
  busyLabel,
  successLabel,
  onSubmit,
}) {
  const initial = Object.fromEntries(fields.map((field) => [field.name, '']))
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const update = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onSubmit(values)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The request did not send. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <p className="form-success" role="status">
        {successLabel}
      </p>
    )
  }

  return (
    <form className="request-form" onSubmit={handleSubmit}>
      {fields.map((field) => (
        <label key={field.name} className="request-form__field">
          <span>{field.label}</span>
          {field.type === 'textarea' ? (
            <textarea
              name={field.name}
              required={field.required !== false}
              rows={field.rows || 4}
              value={values[field.name]}
              onChange={(event) => update(field.name, event.target.value)}
            />
          ) : field.type === 'select' ? (
            <select
              name={field.name}
              required={field.required !== false}
              value={values[field.name]}
              onChange={(event) => update(field.name, event.target.value)}
            >
              <option value="">Choose one</option>
              {field.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={field.type || 'text'}
              name={field.name}
              required={field.required !== false}
              value={values[field.name]}
              onChange={(event) => update(field.name, event.target.value)}
              autoComplete={field.autoComplete}
            />
          )}
        </label>
      ))}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn btn--gold" type="submit" disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </button>
    </form>
  )
}
