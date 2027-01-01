import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../../context/SessionContext'
import { downloadQuotePdf } from '../../lib/downloadQuotePdf'
import QuoteWizard from './QuoteWizard'

const lenis = vi.hoisted(() => ({ stop: vi.fn(), start: vi.fn() }))

vi.mock('../../lib/downloadQuotePdf', () => ({
  downloadQuotePdf: vi.fn(() => Promise.resolve()),
}))

vi.mock('../../lib/motion', () => ({
  getLenis: () => lenis,
}))

const respond = (status, body) =>
  Promise.resolve({ ok: status < 400, status, text: async () => JSON.stringify(body) })

let emailCalls
let emailFails
let progressCalls

beforeEach(() => {
  emailCalls = []
  emailFails = false
  progressCalls = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url, options) => {
      if (url === '/api/auth/me') {
        return respond(200, { email: 'client@example.com', displayName: 'Client' })
      }
      if (url === '/api/email/quote') {
        emailCalls.push(JSON.parse(options.body))
        return emailFails
          ? respond(502, { detail: 'We could not send the email.' })
          : respond(200, { ok: true })
      }
      if (String(url).startsWith('/api/me/quotes/') && options?.method === 'PUT') {
        progressCalls.push({ url, body: JSON.parse(options.body) })
        return respond(200, { ok: true })
      }
      return respond(404, {})
    }),
  )
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  delete Element.prototype.scrollIntoView
  document.body.innerHTML = ''
})

function renderWizard(onClose = () => {}, serviceId = 'website', props = {}) {
  return render(
    <SessionProvider>
      <QuoteWizard serviceId={serviceId} onClose={onClose} {...props} />
    </SessionProvider>,
  )
}

function chooseIndividual() {
  fireEvent.click(screen.getByRole('button', { name: /^individual/i }))
}

function chooseOrganization() {
  fireEvent.click(screen.getByRole('button', { name: /organization/i }))
}

function pick(label, option) {
  fireEvent.click(screen.getByLabelText(label))
  fireEvent.click(screen.getByRole('option', { name: option }))
}

const clickSeeQuotation = () => fireEvent.click(screen.getByRole('button', { name: 'See Quotation' }))
const clickBack = () => fireEvent.click(screen.getByRole('button', { name: 'Back' }))

describe('QuoteWizard', () => {
  it('offers the new timelines and no budget field', () => {
    renderWizard()
    chooseIndividual()
    expect(screen.queryByLabelText(/budget/i)).toBeNull()
    fireEvent.click(screen.getByLabelText(/^timeline$/i))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Flexible',
      'Within 1 month',
      'Within 2 months',
      'Within 3 months',
    ])
  })

  it('emails the quote once per set of choices', async () => {
    renderWizard()
    chooseIndividual()
    await waitFor(() => expect(fetch).toHaveBeenCalled())
    pick(/^timeline$/i, 'Flexible')
    expect(emailCalls).toHaveLength(0)
    clickSeeQuotation()

    expect(screen.getByRole('status').textContent).toBe('Sending to client@example.com…')
    await screen.findByText(/sent to/i)
    expect(emailCalls).toHaveLength(1)
    expect(screen.getByText(emailCalls[0].reference)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /download quotation/i }))
    await waitFor(() => expect(downloadQuotePdf).toHaveBeenCalled())
    expect(downloadQuotePdf.mock.calls[0][0].reference).toBe(emailCalls[0].reference)

    clickBack()
    clickSeeQuotation()
    expect(screen.getByRole('status').textContent).toBe('Sent to client@example.com')
    expect(emailCalls).toHaveLength(1)

    clickBack()
    pick(/^timeline$/i, 'Within 1 month')
    clickSeeQuotation()
    await screen.findByText(/sent to/i)
    expect(emailCalls).toHaveLength(2)
    expect(emailCalls[1].answers.timeline).toBe('Within 1 month')
  })

  it('keeps the quotation hidden until See Quotation is clicked', async () => {
    renderWizard()
    chooseIndividual()
    clickSeeQuotation()
    expect(screen.getByRole('alert').textContent).toContain('Choose a timeline')
    expect(emailCalls).toHaveLength(0)

    pick(/^timeline$/i, 'Flexible')
    expect(screen.queryByText(/preliminary estimate/i)).toBeNull()
    expect(screen.queryByText(/client@example.com/i)).toBeNull()

    clickSeeQuotation()
    expect(screen.getByRole('list', { name: 'Step 3 of 3: Quote' })).toBeTruthy()
    expect(screen.getByText(/preliminary estimate/i)).toBeTruthy()
    await screen.findByText(/sent to/i)
    expect(emailCalls).toHaveLength(1)

    clickBack()
    expect(screen.queryByText(/preliminary estimate/i)).toBeNull()
  })

  it('allows retry and download after a failed send', async () => {
    emailFails = true
    renderWizard()
    chooseIndividual()
    pick(/^timeline$/i, 'Flexible')
    clickSeeQuotation()

    expect((await screen.findByRole('alert')).textContent).toContain('We could not send the email.')
    expect(screen.getByRole('button', { name: /download quotation/i }).disabled).toBe(false)

    emailFails = false
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByText(/sent to/i)
    expect(emailCalls).toHaveLength(2)
    expect(emailCalls[1].reference).toBe(emailCalls[0].reference)
  })

  it('requires a sub-option for organization add-ons that have them', async () => {
    renderWizard(() => {}, 'web-app')
    chooseOrganization()
    fireEvent.change(screen.getByLabelText(/organization name/i), { target: { value: 'Acme' } })
    pick(/number of users/i, '1–10 users')
    expect(screen.queryByRole('checkbox', { name: /third-party/i })).toBeNull()

    const notifications = screen.getByRole('checkbox', { name: /^notifications/i })
    fireEvent.click(notifications)
    fireEvent.click(screen.getByRole('checkbox', { name: 'SMS' }))
    fireEvent.click(notifications)
    fireEvent.click(notifications)
    expect(screen.getByRole('checkbox', { name: 'SMS' }).checked).toBe(false)

    clickSeeQuotation()
    expect(screen.getByRole('alert').textContent).toContain('Notifications')
    expect(emailCalls).toHaveLength(0)

    fireEvent.click(screen.getByRole('checkbox', { name: 'WhatsApp' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /^payments/i }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'M-Pesa' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Bank' }))
    clickSeeQuotation()

    expect(screen.getByText('M-Pesa, Bank')).toBeTruthy()
    await screen.findByText(/sent to/i)
    expect(emailCalls[0].addonOptions).toEqual({
      payments: ['M-Pesa', 'Bank'],
      notifications: ['WhatsApp'],
    })
  })

  it('advances as soon as a client type is chosen', () => {
    renderWizard()
    expect(screen.queryByRole('button', { name: 'See Quotation' })).toBeNull()

    const choice = screen.getByRole('button', { name: /^individual/i })
    choice.focus()
    fireEvent.click(choice)
    expect(screen.getByRole('list', { name: 'Step 2 of 3: Details' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'See Quotation' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('dialog'))

    clickBack()
    const previous = screen.getByRole('button', { name: /^individual/i })
    expect(previous.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(previous)
    expect(screen.getByLabelText(/^timeline$/i)).toBeTruthy()

    clickBack()
    chooseOrganization()
    expect(screen.getByLabelText(/organization name/i)).toBeTruthy()
  })

  it('shows organization fields when organization is selected', () => {
    renderWizard()
    chooseOrganization()

    expect(screen.getByLabelText(/organization name/i)).toBeTruthy()
    expect(screen.getByLabelText(/number of users/i)).toBeTruthy()
    expect(screen.queryByLabelText(/^timeline$/i)).toBeNull()
  })

  it('shows individual timeline when individual is selected', () => {
    renderWizard()
    chooseIndividual()

    expect(screen.getByLabelText(/^timeline$/i)).toBeTruthy()
    expect(screen.queryByLabelText(/organization name/i)).toBeNull()
  })

  it('renders as a modal attached to the document body', () => {
    const { container } = renderWizard()
    const dialog = screen.getByRole('dialog', { name: 'Get quotation for Website' })

    expect(container.contains(dialog)).toBe(false)
    expect(dialog.parentElement.parentElement).toBe(document.body)
    expect(dialog.parentElement.classList.contains('auth-modal-overlay')).toBe(true)
  })

  it('locks page scrolling while open and restores focus on close', () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()

    const { unmount } = renderWizard()
    expect(lenis.stop).toHaveBeenCalledTimes(1)
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.activeElement).toBe(screen.getByRole('dialog'))

    unmount()
    expect(lenis.start).toHaveBeenCalledTimes(1)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(trigger)
  })

  it('closes on Escape', () => {
    const onClose = vi.fn()
    renderWizard(onClose)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('lets a dropdown accept only its listed options', () => {
    renderWizard()
    chooseIndividual()
    const timeline = screen.getByLabelText(/^timeline$/i)
    expect(timeline.tagName).toBe('BUTTON')
    fireEvent.click(timeline)
    fireEvent.keyDown(timeline, { key: 'A' })
    expect(timeline.textContent).toBe('Choose one')
    expect(screen.queryByText('No match')).toBeNull()
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Flexible',
      'Within 1 month',
      'Within 2 months',
      'Within 3 months',
    ])
    fireEvent.click(screen.getByRole('option', { name: 'Within 1 month' }))
    expect(timeline.textContent).toBe('Within 1 month')
  })

  it('closes only an open dropdown on Escape', () => {
    const onClose = vi.fn()
    renderWizard(onClose)
    chooseIndividual()
    const timeline = screen.getByLabelText(/^timeline$/i)
    fireEvent.click(timeline)
    expect(screen.getByRole('listbox')).toBeTruthy()

    fireEvent.keyDown(timeline, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes on a backdrop click but not a click inside the card', () => {
    const onClose = vi.fn()
    renderWizard(onClose)
    const dialog = screen.getByRole('dialog')

    fireEvent.click(dialog)
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.pointerDown(dialog)
    fireEvent.click(dialog.parentElement)
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.pointerDown(dialog.parentElement)
    fireEvent.click(dialog.parentElement)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('goes back a step, then closes from the first step', () => {
    const onClose = vi.fn()
    renderWizard(onClose)
    chooseIndividual()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('Who is this for?')).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('returns to earlier steps from the stepper', () => {
    renderWizard()
    const prev = screen.getByRole('button', { name: 'Previous step' })
    expect(prev.disabled).toBe(true)
    expect(screen.getByRole('list', { name: 'Step 1 of 3: Client' })).toBeTruthy()

    chooseIndividual()
    expect(screen.getByRole('list', { name: 'Step 2 of 3: Details' })).toBeTruthy()
    fireEvent.click(prev)
    expect(screen.getByText('Who is this for?')).toBeTruthy()

    chooseIndividual()
    fireEvent.click(screen.getByRole('button', { name: 'Go back to Client' }))
    expect(screen.getByText('Who is this for?')).toBeTruthy()
  })

  it('saves progress as soon as a quotation is opened and again on close', async () => {
    const { unmount } = renderWizard()
    await waitFor(() => expect(progressCalls.length).toBeGreaterThan(0))
    expect(progressCalls[0]).toEqual({
      url: '/api/me/quotes/website',
      body: {
        stepIndex: 0,
        clientType: '',
        answers: {},
        addonIds: [],
        addonOptions: {},
      },
    })

    chooseIndividual()
    await waitFor(() =>
      expect(progressCalls.at(-1).body).toMatchObject({ stepIndex: 1, clientType: 'individual' }),
    )

    unmount()
    await waitFor(() =>
      expect(progressCalls.at(-1).body).toMatchObject({ stepIndex: 1, clientType: 'individual' }),
    )
  })

  it('restores an unfinished quotation at the step the user left', async () => {
    renderWizard(() => {}, 'website', {
      initialProgress: {
        stepIndex: 1,
        clientType: 'individual',
        answers: { timeline: 'Flexible' },
        addonIds: [],
        addonOptions: {},
      },
    })

    expect(screen.getByRole('list', { name: 'Step 2 of 3: Details' })).toBeTruthy()
    expect(screen.getByLabelText(/^timeline$/i).value).toBe('Flexible')
    await waitFor(() =>
      expect(progressCalls[0].body).toMatchObject({
        stepIndex: 1,
        clientType: 'individual',
        answers: { timeline: 'Flexible' },
      }),
    )
  })

  it('keeps Tab focus inside the modal', () => {
    renderWizard()
    const first = screen.getByRole('button', { name: /^individual/i })
    const last = screen.getByRole('button', { name: 'Back' })

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
  })
})
