import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import FilterSelect from '../FilterSelect'
import {
  addonsForService,
  clientTypeOptions,
  getCustomService,
  individualTimelineOptions,
  organizationComplianceOptions,
  organizationIntegrationOptions,
  organizationUserCountOptions,
} from '../../data/customServices'
import { buildQuote, quoteInput } from '../../lib/quoteCalculator'
import { companyEmail, sendQuoteEmail } from '../../lib/email'
import { getLenis } from '../../lib/motion'
import { useSession } from '../../context/SessionContext'
import QuoteSummary from './QuoteSummary'

const STEPS = ['client', 'details', 'summary']
const STEP_TITLES = ['Client', 'Details', 'Quote']
const FOCUSABLE = 'button:not(:disabled):not([tabindex="-1"]), input:not(:disabled)'

/** Safari does not focus buttons on click, so fall back to the service's quote button. */
function findTrigger(service) {
  const active = document.activeElement
  if (active && active !== document.body && active.id !== 'main-content') return active
  if (!service) return null
  const label = `Get quotation for ${service.title}`
  return [...document.querySelectorAll('.service-row__quote')].find(
    (button) => button.getAttribute('aria-label') === label,
  )
}

export default function QuoteWizard({ serviceId, onClose }) {
  const titleId = useId()
  const eyebrowId = `${titleId}-eyebrow`
  const dialogRef = useRef(null)
  const bodyRef = useRef(null)
  const pressedInside = useRef(false)
  const { user } = useSession()
  const service = getCustomService(serviceId)

  const [stepIndex, setStepIndex] = useState(0)
  const [clientType, setClientType] = useState('')
  const [answers, setAnswers] = useState({})
  const [addonIds, setAddonIds] = useState([])
  const [addonOptions, setAddonOptions] = useState({})
  const [busyPdf, setBusyPdf] = useState(false)
  // Issued quotes and their email status, keyed by the choices behind them.
  const issuedRef = useRef(new Map())
  const [issuedKey, setIssuedKey] = useState('')
  const [emailStatus, setEmailStatus] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    const trigger = findTrigger(getCustomService(serviceId))
    const lenis = getLenis()
    const prevOverflow = document.body.style.overflow
    lenis?.stop()
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = prevOverflow
      lenis?.start()
      trigger?.focus({ preventScroll: true })
    }
  }, [serviceId])

  useEffect(() => {
    const onKey = (event) => {
      // An open dropdown handles Escape itself and marks the event as handled.
      if (event.key === 'Escape' && !event.defaultPrevented) {
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const outside = active === dialogRef.current || !dialogRef.current.contains(active)
      if (event.shiftKey && (outside || active === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    // The control that changed steps may have unmounted.
    if (dialogRef.current && !dialogRef.current.contains(document.activeElement)) {
      dialogRef.current.focus({ preventScroll: true })
    }
  }, [stepIndex])

  const draft = useMemo(() => {
    if (!service || !clientType || stepIndex < 1) return null
    try {
      return buildQuote({
        serviceId: service.id,
        clientType,
        answers,
        selectedAddonIds: addonIds,
        addonOptions,
        contactEmail: companyEmail,
      })
    } catch {
      return null
    }
  }, [service, clientType, answers, addonIds, addonOptions, stepIndex])

  if (!service) return null

  const availableAddons = addonsForService(service, clientType)
  const step = STEPS[stepIndex]
  const draftKey = draft ? JSON.stringify(quoteInput(draft)) : ''
  const quote =
    step === 'summary' ? issuedRef.current.get(issuedKey) : issuedRef.current.get(draftKey) || draft
  const delivery = emailStatus[issuedKey]
  const recipient = user?.email || ''

  const setAnswer = (name, value) => {
    setAnswers((current) => ({ ...current, [name]: value }))
  }

  const toggleAddon = (id) => {
    setError('')
    if (addonIds.includes(id)) {
      setAddonIds(addonIds.filter((item) => item !== id))
      setAddonOptions(({ [id]: _removed, ...rest }) => rest)
    } else {
      setAddonIds([...addonIds, id])
    }
  }

  const toggleOption = (id, option) => {
    setError('')
    setAddonOptions((current) => {
      const picked = current[id] || []
      return {
        ...current,
        [id]: picked.includes(option) ? picked.filter((item) => item !== option) : [...picked, option],
      }
    })
  }

  const sendEmail = async (key) => {
    const mark = (status) => setEmailStatus((current) => ({ ...current, [key]: status }))
    mark({ state: 'sending' })
    try {
      await sendQuoteEmail(issuedRef.current.get(key))
      mark({ state: 'sent' })
    } catch (err) {
      mark({ state: 'failed', error: err instanceof Error ? err.message : 'Could not send email.' })
    }
  }

  const canAdvanceFromClient = Boolean(clientType)
  const canAdvanceFromDetails =
    clientType === 'individual'
      ? Boolean(answers.timeline)
      : Boolean(answers.userCount && answers.companyName?.trim())

  const goNext = () => {
    setError('')
    if (step === 'client') {
      if (canAdvanceFromClient) setStepIndex(1)
      return
    }
    if (!canAdvanceFromDetails) {
      setError(
        clientType === 'organization'
          ? 'Add your organization name and expected number of users.'
          : 'Choose a timeline to continue.',
      )
      return
    }
    const incomplete = availableAddons.find(
      (addon) => addon.options && addonIds.includes(addon.id) && !addonOptions[addon.id]?.length,
    )
    if (incomplete) {
      setError(`Choose at least one option under ${incomplete.label}, or untick it.`)
      return
    }
    if (!draft) return
    if (!issuedRef.current.has(draftKey)) issuedRef.current.set(draftKey, draft)
    setIssuedKey(draftKey)
    setStepIndex(2)
    const previous = emailStatus[draftKey]?.state
    if (previous !== 'sending' && previous !== 'sent') void sendEmail(draftKey)
  }

  const goToStep = (index) => {
    setError('')
    setStepIndex(index)
  }

  const goBack = () => goToStep(Math.max(stepIndex - 1, 0))

  const handleDownload = async () => {
    if (!quote) return
    setError('')
    setBusyPdf(true)
    try {
      const { downloadQuotePdf } = await import('../../lib/downloadQuotePdf')
      await downloadQuotePdf(quote)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate PDF.')
    } finally {
      setBusyPdf(false)
    }
  }

  const retryEmail = () => {
    // The retry button unmounts, so keep focus inside the dialog.
    dialogRef.current?.focus({ preventScroll: true })
    void sendEmail(issuedKey)
  }

  const modal = (
    <div
      className="auth-modal-overlay quote-wizard-overlay"
      role="presentation"
      data-lenis-prevent
      onPointerDown={(event) => {
        pressedInside.current = event.target !== event.currentTarget
      }}
      onClick={() => {
        // Ignore text selections that start in the card and end on the backdrop.
        if (!pressedInside.current) onClose()
        pressedInside.current = false
      }}
    >
      <div
        ref={dialogRef}
        className="auth-modal-card quote-wizard"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${eyebrowId} ${titleId}`}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="quote-wizard__head">
          <p className="quote-wizard__eyebrow" id={eyebrowId}>
            Get quotation for
          </p>
          <h2 id={titleId}>{service.title}</h2>
        </header>

        <div className="quote-wizard__stepper">
          <button
            type="button"
            className="quote-wizard__prev"
            aria-label="Previous step"
            disabled={stepIndex === 0}
            onClick={goBack}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="m15 18-6-6 6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <ol
            className="quote-wizard__steps"
            aria-label={`Step ${stepIndex + 1} of ${STEPS.length}: ${STEP_TITLES[stepIndex]}`}
          >
            {STEP_TITLES.map((label, index) => (
              <li
                key={label}
                className={index <= stepIndex ? 'is-active' : undefined}
                aria-current={index === stepIndex ? 'step' : undefined}
              >
                {index < stepIndex ? (
                  <button
                    type="button"
                    className="quote-wizard__step"
                    aria-label={`Go back to ${label}`}
                    onClick={() => goToStep(index)}
                  />
                ) : (
                  <span className="quote-wizard__step">
                    <span className="quote-wizard__sr-only">{label}</span>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="quote-wizard__body" ref={bodyRef}>
          {step === 'client' ? (
            <fieldset className="quote-wizard__fieldset">
              <legend>Who is this for?</legend>
              <div className="quote-wizard__choices">
                {clientTypeOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`quote-wizard__choice${clientType === option.id ? ' is-selected' : ''}`}
                    aria-pressed={clientType === option.id}
                    onClick={() => setClientType(option.id)}
                  >
                    <span className="quote-wizard__choice-label">{option.label}</span>
                    <span className="quote-wizard__choice-hint">{option.hint}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}

          {step === 'details' ? (
            <div className="quote-wizard__form-grid">
              {clientType === 'individual' ? (
                <div className="request-form__field">
                  <label htmlFor="timeline">Timeline</label>
                  <FilterSelect
                    id="timeline"
                    name="timeline"
                    options={individualTimelineOptions}
                    value={answers.timeline || ''}
                    onChange={(value) => setAnswer('timeline', value)}
                  />
                </div>
              ) : (
                <>
                  <div className="request-form__field">
                    <label htmlFor="companyName">Organization name</label>
                    <input
                      id="companyName"
                      name="companyName"
                      type="text"
                      required
                      maxLength={120}
                      value={answers.companyName || ''}
                      onChange={(event) => setAnswer('companyName', event.target.value)}
                    />
                  </div>
                  <div className="request-form__field">
                    <label htmlFor="userCount">Number of users</label>
                    <FilterSelect
                      id="userCount"
                      name="userCount"
                      options={organizationUserCountOptions}
                      value={answers.userCount || ''}
                      onChange={(value) => setAnswer('userCount', value)}
                    />
                  </div>
                  <div className="request-form__field">
                    <label htmlFor="startDate">Target start or go-live</label>
                    <input
                      id="startDate"
                      name="startDate"
                      type="date"
                      value={answers.startDate || ''}
                      onChange={(event) => setAnswer('startDate', event.target.value)}
                    />
                  </div>
                  <div className="request-form__field">
                    <label htmlFor="integrations">Integrations</label>
                    <FilterSelect
                      id="integrations"
                      name="integrations"
                      options={organizationIntegrationOptions}
                      value={answers.integrations || 'None planned'}
                      onChange={(value) => setAnswer('integrations', value)}
                    />
                  </div>
                  <div className="request-form__field">
                    <label htmlFor="compliance">Compliance needs</label>
                    <FilterSelect
                      id="compliance"
                      name="compliance"
                      options={organizationComplianceOptions}
                      value={answers.compliance || 'None'}
                      onChange={(value) => setAnswer('compliance', value)}
                    />
                  </div>
                </>
              )}

              {availableAddons.length ? (
                <fieldset className="quote-wizard__addons">
                  <legend>Optional add-ons</legend>
                  <ul>
                    {availableAddons.map((addon) => (
                      <li key={addon.id}>
                        <label className="quote-wizard__addon">
                          <input
                            type="checkbox"
                            checked={addonIds.includes(addon.id)}
                            onChange={() => toggleAddon(addon.id)}
                          />
                          <span>
                            <strong>{addon.label}</strong>
                            <small>{addon.description}</small>
                          </span>
                        </label>
                        {addon.options && addonIds.includes(addon.id) ? (
                          <div
                            className="quote-wizard__suboptions"
                            role="group"
                            aria-label={`${addon.label} options`}
                          >
                            {addon.options.map((option) => (
                              <label key={option} className="quote-wizard__suboption">
                                <input
                                  type="checkbox"
                                  checked={Boolean(addonOptions[addon.id]?.includes(option))}
                                  onChange={() => toggleOption(addon.id, option)}
                                />
                                {option}
                              </label>
                            ))}
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </fieldset>
              ) : null}

              {quote ? <QuoteSummary quote={quote} /> : null}
            </div>
          ) : null}

          {step === 'summary' && quote ? (
            <div className="quote-wizard__summary-step">
              <QuoteSummary quote={quote} />
              <div className="quote-wizard__quote-actions">
                <button type="button" className="btn btn--gold" disabled={busyPdf} onClick={handleDownload}>
                  {busyPdf ? 'Preparing PDF…' : 'Download quotation (PDF)'}
                </button>
              </div>
              <div className="quote-wizard__email">
                {delivery?.state === 'failed' ? (
                  <>
                    <p className="form-error quote-wizard__email-status" role="alert">
                      {delivery.error} You can still download the PDF.
                    </p>
                    <button type="button" className="btn btn--outline" onClick={retryEmail}>
                      Retry
                    </button>
                  </>
                ) : (
                  <p className="quote-wizard__email-status" role="status">
                    {delivery?.state === 'sent' ? (
                      <>
                        Sent to <strong>{recipient}</strong>
                      </>
                    ) : (
                      <>
                        Sending to <strong>{recipient}</strong>…
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <footer className="quote-wizard__foot">
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          {step !== 'summary' ? (
            <>
              {step === 'details' && recipient ? (
                <p className="quote-wizard__email-hint">
                  Continuing emails this quote to {recipient}
                </p>
              ) : null}
              <button key="next" type="button" className="btn btn--gold" onClick={goNext}>
                Continue
              </button>
            </>
          ) : (
            <button key="done" type="button" className="btn btn--gold" onClick={onClose}>
              Done
            </button>
          )}
          <button type="button" className="auth-modal-back" onClick={stepIndex > 0 ? goBack : onClose}>
            Back
          </button>
        </footer>
      </div>
    </div>
  )

  return createPortal(modal, document.body)
}
