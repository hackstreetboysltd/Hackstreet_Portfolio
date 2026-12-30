import { useState } from 'react'
import FilterSelect from './FilterSelect'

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
        <div key={field.name} className="request-form__field">
          <label htmlFor={field.name}>{field.label}</label>
          {field.type === 'textarea' ? (
            <textarea
              id={field.name}
              name={field.name}
              required={field.required !== false}
              rows={field.rows || 4}
              maxLength={field.maxLength}
              value={values[field.name]}
              onChange={(event) => update(field.name, event.target.value)}
            />
          ) : field.type === 'select' ? (
            <FilterSelect
              id={field.name}
              name={field.name}
              options={field.options}
              required={field.required !== false}
              value={values[field.name]}
              onChange={(next) => update(field.name, next)}
            />
          ) : (
            <input
              id={field.name}
              type={field.type || 'text'}
              name={field.name}
              required={field.required !== false}
              value={values[field.name]}
              onChange={(event) => update(field.name, event.target.value)}
              autoComplete={field.autoComplete}
              maxLength={field.maxLength}
            />
          )}
        </div>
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
