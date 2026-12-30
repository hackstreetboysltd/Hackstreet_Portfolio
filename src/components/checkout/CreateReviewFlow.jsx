import { useEffect, useState } from 'react'
import './create-review-flow.css'

export function CreateReviewField({ label, htmlFor, children }) {
  const LabelTag = htmlFor ? 'label' : 'div'
  return (
    <div className="create-review-field">
      <LabelTag className="create-review-field-label" htmlFor={htmlFor}>
        {label}
      </LabelTag>
      {children}
    </div>
  )
}

export function CreateReviewRow({ label, value, children }) {
  return (
    <div className="create-review-row">
      <span className="create-review-row-label">{label}</span>
      <div className="create-review-row-value">{children ?? value}</div>
    </div>
  )
}

export default function CreateReviewFlow({
  steps,
  validateStep,
  renderDetails,
  renderStep,
  renderReview,
  onSubmit,
  onClose,
  busy = false,
  submitLabel = 'Submit',
  continueLabel = 'Continue',
  busyLabel = 'Working…',
  titleId = 'create-review-flow-title',
  headerBack = true,
  primaryDisabled = false,
}) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const current = steps[step] || steps[0]
  const isLastStep = step >= steps.length - 1

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const gate = () => {
    if (typeof validateStep !== 'function') return null
    const message = validateStep(current, { reason: isLastStep ? 'submit' : 'advance' })
    return message ? String(message) : null
  }

  const goNext = () => {
    const stepError = gate()
    if (stepError) {
      setError(stepError)
      return
    }
    setError('')
    setStep((s) => Math.min(s + 1, steps.length - 1))
  }

  const goBack = () => {
    setError('')
    setStep((s) => Math.max(s - 1, 0))
  }

  const handleSubmit = () => {
    const stepError = gate()
    if (stepError) {
      setError(stepError)
      return
    }
    setError('')
    onSubmit()
  }

  return (
    <div className="create-review-flow" data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="create-review-flow-sheet">
        <div className="create-review-flow-header">
          <div className="create-review-flow-header-row">
            <div>
              {headerBack && step > 0 ? (
                <button type="button" className="create-review-flow-header-back" onClick={goBack} disabled={busy} aria-label="Back">
                  ←
                </button>
              ) : null}
            </div>
            <div className="create-review-flow-heading">
              <h1 id={titleId} className="create-review-flow-title">
                {current.title}
              </h1>
              {current.hint ? <p className="create-review-flow-hint">{current.hint}</p> : null}
            </div>
            <button type="button" className="create-review-icon-btn" onClick={onClose} aria-label="Close" disabled={busy}>
              ×
            </button>
          </div>
          {steps.length > 1 ? (
            <div
              className="create-review-flow-progress"
              role="progressbar"
              aria-valuenow={step + 1}
              aria-valuemin={1}
              aria-valuemax={steps.length}
            >
              {steps.map((s, i) => (
                <div key={s.id} className={`create-review-flow-progress-seg${i <= step ? ' active' : ''}`} />
              ))}
            </div>
          ) : null}
        </div>

        <div className="create-review-flow-body">
          {current.id === 'details' && renderDetails ? renderDetails() : null}
          {current.id === 'review' && renderReview ? renderReview() : null}
          {current.id !== 'details' && current.id !== 'review' && renderStep ? renderStep(current) : null}
        </div>

        {error ? (
          <p className="create-review-flow-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="create-review-flow-footer">
          <div className="create-review-flow-actions">
            {isLastStep ? (
              <button
                type="button"
                className="create-review-flow-primary"
                onClick={handleSubmit}
                disabled={busy || primaryDisabled}
              >
                {busy ? busyLabel : submitLabel}
              </button>
            ) : (
              <button
                type="button"
                className="create-review-flow-primary"
                onClick={goNext}
                disabled={busy || primaryDisabled}
              >
                {continueLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}