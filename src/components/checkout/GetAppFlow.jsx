import { useState } from 'react'
import { api, formatKsh } from '../../lib/api'
import { useSession } from '../../context/SessionContext'
import { officialName } from '../../data/suites'
import CreateReviewFlow, { CreateReviewField, CreateReviewRow } from './CreateReviewFlow'

const STEPS = [
  { id: 'details', title: 'Your details', hint: 'Tell us about your organisation.' },
  { id: 'review', title: 'Review' },
  { id: 'pay', title: 'Pay with M-Pesa' },
  { id: 'done', title: 'You are set' },
]

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export default function GetAppFlow({ app, onClose, onPaid }) {
  const { user } = useSession()
  const [organisation, setOrganisation] = useState('')
  const [note, setNote] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [done, setDone] = useState(false)
  const [externalError, setExternalError] = useState('')

  const purchasable = app.priceKsh != null && app.priceKsh >= 10
  const productName = officialName(app)

  const validateStep = (step, { reason }) => {
    if (step.id === 'details') {
      if (!organisation.trim()) return 'Organisation is required.'
      if (!note.trim()) return 'Tell us what you need.'
    }
    if (step.id === 'pay') {
      if (!phone.trim()) return 'Enter the M-Pesa number for the prompt.'
    }
    return null
  }

  async function startPayment() {
    if (!purchasable) {
      setExternalError('This app is not available for self-serve purchase yet.')
      return
    }
    setBusy(true)
    setExternalError('')
    try {
      const created = await api('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          appSlug: app.slug,
          organisation: organisation.trim(),
          note: note.trim(),
          phone: phone.trim(),
        }),
      })
      setWaiting(true)
      const deadline = Date.now() + 120_000
      while (Date.now() < deadline) {
        const status = await api(`/api/checkout/${created.orderId}/status`)
        if (status.paid) {
          setWaiting(false)
          setDone(true)
          onPaid?.()
          return
        }
        if (status.status === 'failed' || status.status === 'cancelled') break
        await sleep(2500)
      }
      setExternalError('M-Pesa did not complete. Check your phone and try again.')
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : 'Checkout failed.')
    } finally {
      setWaiting(false)
      setBusy(false)
    }
  }

  if (!purchasable) {
    return (
      <CreateReviewFlow
        steps={[{ id: 'details', title: `Get ${app.name}` }]}
        onClose={onClose}
        onSubmit={onClose}
        submitLabel="Close"
        renderDetails={() => (
          <p>Pricing is not set for this app yet. Use Collaborate or Contact and we will follow up.</p>
        )}
      />
    )
  }

  if (done) {
    return (
      <CreateReviewFlow
        steps={[{ id: 'done', title: 'Payment received' }]}
        onClose={onClose}
        onSubmit={onClose}
        submitLabel={app.launchUrl ? 'Launch app' : 'Done'}
        renderDetails={() => (
          <>
            <p>Your purchase of {productName} is confirmed. We emailed your receipt and next steps.</p>
            {app.launchUrl ? (
              <p>
                <a href={app.launchUrl} target="_blank" rel="noreferrer">
                  Open {productName}
                </a>
              </p>
            ) : null}
          </>
        )}
      />
    )
  }

  return (
    <CreateReviewFlow
      steps={STEPS.slice(0, 3)}
      validateStep={validateStep}
      onClose={onClose}
      onSubmit={() => {
        if (waiting) return
        void startPayment()
      }}
      submitLabel={waiting ? 'Waiting for M-Pesa…' : 'Receive Prompt'}
      continueLabel="Continue"
      busy={busy || waiting}
      busyLabel="Waiting for M-Pesa…"
      primaryDisabled={waiting}
      renderDetails={() => (
        <>
          <CreateReviewField label="Your name">
            <input readOnly value={user?.displayName || user?.email || ''} />
          </CreateReviewField>
          <CreateReviewField label="Email">
            <input readOnly value={user?.email || ''} />
          </CreateReviewField>
          <CreateReviewField label="Organisation" htmlFor="get-org">
            <input
              id="get-org"
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
              autoComplete="organization"
            />
          </CreateReviewField>
          <CreateReviewField label="What do you need?" htmlFor="get-note">
            <textarea id="get-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </CreateReviewField>
          {externalError ? (
            <p className="create-review-flow-error" role="alert">
              {externalError}
            </p>
          ) : null}
        </>
      )}
      renderReview={() => (
        <>
          <CreateReviewRow label="App" value={productName} />
          <CreateReviewRow label="Price" value={formatKsh(app.priceKsh)} />
          <CreateReviewRow label="Buyer" value={user?.displayName || user?.email} />
          <CreateReviewRow label="Email" value={user?.email} />
          <CreateReviewRow label="Organisation" value={organisation.trim()} />
          <CreateReviewRow label="Notes" value={note.trim()} />
        </>
      )}
      renderStep={(step) =>
        step.id === 'pay' ? (
          <CreateReviewField label="M-Pesa phone" htmlFor="get-phone">
            <input
              id="get-phone"
              type="tel"
              inputMode="tel"
              placeholder="07XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
            />
            <p className="create-review-flow-hint">Approve the STK push on this number.</p>
          </CreateReviewField>
        ) : null
      }
    />
  )
}