import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../context/SessionContext'
import { downloadQuotePdf } from '../lib/downloadQuotePdf'
import { formatKsh } from '../lib/api'
import { buildQuote } from '../lib/quoteCalculator'
import Profile from './Profile'

vi.mock('../lib/downloadQuotePdf', () => ({
  downloadQuotePdf: vi.fn(() => Promise.resolve()),
}))

const me = {
  id: 'u1',
  email: 'pat@example.com',
  displayName: 'Pat',
  isStaff: false,
}

const quote = buildQuote({
  serviceId: 'website',
  clientType: 'individual',
  answers: { timeline: 'Flexible' },
  selectedAddonIds: [],
})

function jsonResponse(body, ok = true) {
  const payload = JSON.stringify(body)
  return Promise.resolve({
    ok,
    status: ok ? 200 : 500,
    text: async () => payload,
  })
}

function renderProfile({ entitlements = [], quotes = () => [], user = me } = {}) {
  vi.stubGlobal('fetch', (url) => {
    if (String(url).includes('/api/auth/me')) return jsonResponse(user)
    if (String(url).includes('/api/me/entitlements')) return jsonResponse({ entitlements })
    if (String(url).includes('/api/me/quotes')) {
      const rows = quotes()
      return rows ? jsonResponse({ quotes: rows }) : jsonResponse({}, false)
    }
    return jsonResponse({})
  })
  return render(
    <MemoryRouter>
      <SessionProvider>
        <Profile />
      </SessionProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('Profile', () => {
  it('shows account details in the sidebar and a single software section', async () => {
    renderProfile()

    expect(await screen.findByText(/will appear here/i)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Pat' })).toBeTruthy()
    expect(screen.getByText('pat@example.com')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Your software' })).toBeTruthy()
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.queryByText('Account details')).toBeNull()
    expect(document.querySelector('.avatar-circle')?.textContent).toBe('P')
  })

  it('shows the Google profile picture from the signed-in account', async () => {
    const avatarUrl = 'https://lh3.googleusercontent.com/a/photo=s96-c'
    renderProfile({ user: { ...me, avatarUrl } })

    expect(await screen.findByRole('heading', { name: 'Pat' })).toBeTruthy()
    const photo = document.querySelector('.avatar-circle img')
    expect(photo).toBeTruthy()
    expect(photo.getAttribute('src')).toBe('https://lh3.googleusercontent.com/a/photo=s256-c')
    expect(photo.getAttribute('referrerpolicy')).toBe('no-referrer')
  })

  it('lists quoted apps with their status beside purchased apps', async () => {
    renderProfile({
      entitlements: [{ slug: 'demo', name: 'Demo', launchUrl: null }],
      quotes: () => [{ id: 'q1', status: 'quotation_sent', quote }],
    })

    const row = (await screen.findByText('Website')).closest('tr')
    expect(within(row).getByText('Quotation sent')).toBeTruthy()
    expect(row.textContent).toContain(`${formatKsh(15000)} – ${formatKsh(30000)}`)
    expect(screen.getByText('Purchased')).toBeTruthy()
    expect(screen.getByText('2 apps')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'View' }).getAttribute('href')).toBe('/products/demo')

    fireEvent.click(within(row).getByRole('button', { name: 'Download PDF for Website' }))
    await waitFor(() => expect(downloadQuotePdf).toHaveBeenCalledWith(quote))
    expect(within(row).getByRole('link', { name: 'Continue' }).getAttribute('href')).toBe(
      '/products?quote=website',
    )
  })

  it('lists an unfinished quotation and lets the user continue it', async () => {
    renderProfile({
      quotes: () => [
        {
          id: 'q2',
          serviceId: 'website',
          status: 'in_progress',
          quote: null,
          progress: {
            stepIndex: 0,
            clientType: '',
            answers: {},
            addonIds: [],
            addonOptions: {},
          },
        },
      ],
    })

    const row = (await screen.findByText('Website')).closest('tr')
    expect(within(row).getByText('In progress')).toBeTruthy()
    expect(within(row).queryByRole('button', { name: /download pdf/i })).toBeNull()
    expect(within(row).getByRole('link', { name: 'Continue' }).getAttribute('href')).toBe(
      '/products?quote=website',
    )
    expect(screen.getByText('1 app')).toBeTruthy()
    expect(screen.queryByText(/will appear here/i)).toBeNull()
  })

  it('keeps details answers on an unfinished quotation row', async () => {
    renderProfile({
      quotes: () => [
        {
          id: 'q3',
          serviceId: 'web-app',
          status: 'in_progress',
          quote: null,
          progress: {
            stepIndex: 1,
            clientType: 'organization',
            answers: { companyName: 'Acme' },
            addonIds: [],
            addonOptions: {},
          },
        },
      ],
    })

    const row = (await screen.findByText('Online app')).closest('tr')
    expect(within(row).getByText('In progress')).toBeTruthy()
    expect(within(row).getByRole('link', { name: 'Continue' }).getAttribute('href')).toBe(
      '/products?quote=web-app',
    )
  })

  it('lets the user retry when quotations fail to load', async () => {
    let rows = null
    renderProfile({ quotes: () => rows })

    expect((await screen.findByRole('alert')).textContent).toMatch(/could not load/i)
    expect(screen.queryByText(/will appear here/i)).toBeNull()

    rows = [{ id: 'q1', status: 'quotation_sent', quote }]
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Quotation sent')).toBeTruthy()
  })
})
