import { useEffect, useId, useMemo, useRef, useState } from 'react'
import FilterSelect from '../FilterSelect'
import {
  addonsForIds,
  clientTypeOptions,
  getCustomService,
  individualBudgetOptions,
  individualTimelineOptions,
  organizationComplianceOptions,
  organizationIntegrationOptions,
  organizationUserCountOptions,
} from '../../data/customServices'
import { formatQuoteEmailBody, buildQuote } from '../../lib/quoteCalculator'
import { sendCollabRequest } from '../../lib/email'
import { useSession } from '../../context/SessionContext'
import QuoteSummary from './QuoteSummary'

const STEPS = ['client', 'details', 'summary']

export default function QuoteWizard({ serviceId, onClose }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const { user } = useSession()
  const service = getCustomService(serviceId)

  const [stepIndex, setStepIndex] = useState(0)
  const [clientType, setClientType] = useState('')
  const [answers, setAnswers] = useState({})
  const [addonIds, setAddonIds] = useState([])
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [busyPdf, setBusyPdf] = useState(false)
  const [busyEmail, setBusyEmail] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    if (user) {
      setContactName(user.displayName || '')
      setContactEmail(user.email || '')
    }
  }, [user])

  const quote = useMemo(() => {
    if (!service || !clientType || stepIndex < 1) return null
    try {
      return buildQuote({
        serviceId: service.id,
        clientType,
        answers,
        selectedAddonIds: addonIds,
      })
    } catch {
      return null
    }
  }, [service, clientType, answers, addonIds, stepIndex])

  if (!service) return null

  const availableAddons = addonsForIds(service.addonIds)
  const step = STEPS[stepIndex]

  const setAnswer = (name, value) => {
    setAnswers((current) => ({ ...current, [name]: value }))
  }

  const toggleAddon = (id) => {
    setAddonIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const canAdvanceFromClient = Boolean(clientType)
  const canAdvanceFromDetails =
    clientType === 'individual'
      ? Boolean(answers.timeline)
      : Boolean(answers.userCount && answers.companyName?.trim())

  const goNext = () => {
    setError('')
    if (step === 'client' && !canAdvanceFromClient) return
    if (step === 'details' && !canAdvanceFromDetails) {
      setError(
        clientType === 'organization'
          ? 'Add your organization name and expected number of users.'
          : 'Choose a timeline to continue.',
      )
      return
    }
    setStepIndex((i) => Math.min(i + 1, STEPS.length - 1))
  }

  const goBack = () => {
    setError('')
    setStepIndex((i) => Math.max(i - 1, 0))
  }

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

  const handleEmail = async (event) => {
    event.preventDefault()
    if (!quote) return
    setError('')
    setBusyEmail(true)
    try {
      await sendCollabRequest({
        intent: 'Custom software quotation',
        target: service.title,
        name: contactName.trim(),
        email: contactEmail.trim(),
        message: formatQuoteEmailBody(quote),
      })
      setEmailSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send email.')
    } finally {
      setBusyEmail(false)
    }
  }

  return (
    <div className="quote-wizard-overlay" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        className="quote-wizard"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="quote-wizard__head">
          <div>
            <p className="quote-wizard__eyebrow">Get quotation</p>
            <h2 id={titleId}>{service.title}</h2>
          </div>
          <button type="button" className="quote-wizard__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        <ol className="quote-wizard__steps" aria-label="Progress">
          {['Client', 'Details', 'Quote'].map((label, index) => (
            <li key={label} className={index <= stepIndex ? 'is-active' : undefined}>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        <div className="quote-wizard__body">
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
                <>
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
                  <div className="request-form__field">
                    <label htmlFor="budgetBand">Budget band (optional)</label>
                    <FilterSelect
                      id="budgetBand"
                      name="budgetBand"
                      required={false}
                      options={individualBudgetOptions}
                      value={answers.budgetBand || 'Undecided'}
                      onChange={(value) => setAnswer('budgetBand', value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="request-form__field">
                    <label htmlFor="companyName">Organization name</label>
                    <input
                      id="companyName"
                      name="companyName"
                      type="text"
                      required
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
              <form className="quote-wizard__email" onSubmit={handleEmail}>
                <p className="quote-wizard__email-lead">Email me a copy (optional)</p>
                <div className="request-form__field">
                  <label htmlFor="quote-contact-name">Name</label>
                  <input
                    id="quote-contact-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(event) => setContactName(event.target.value)}
                  />
                </div>
                <div className="request-form__field">
                  <label htmlFor="quote-contact-email">Email</label>
                  <input
                    id="quote-contact-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(event) => setContactEmail(event.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn--outline" disabled={busyEmail || emailSent}>
                  {emailSent ? 'Sent to your inbox' : busyEmail ? 'Sending…' : 'Email this quote'}
                </button>
              </form>
            </div>
          ) : null}

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <footer className="quote-wizard__foot">
          {stepIndex > 0 ? (
            <button type="button" className="btn btn--outline" onClick={goBack}>
              Back
            </button>
          ) : (
            <span />
          )}
          {step !== 'summary' ? (
            <button type="button" className="btn btn--gold" onClick={goNext}>
              Continue
            </button>
          ) : (
            <button type="button" className="btn btn--outline" onClick={onClose}>
              Done
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}