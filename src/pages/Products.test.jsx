import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../context/SessionContext'
import Products from './Products'

const lenis = vi.hoisted(() => ({ stop: vi.fn(), start: vi.fn() }))

vi.mock('../lib/motion', () => ({
  getLenis: () => lenis,
  startSmoothScroll: () => () => {},
}))

vi.mock('../components/PhotoStage', () => ({
  default: () => null,
}))

const me = { id: 'u1', email: 'pat@example.com', displayName: 'Pat', isStaff: false }

function jsonResponse(body, ok = true) {
  return Promise.resolve({
    ok,
    status: ok ? 200 : 500,
    text: async () => JSON.stringify(body),
  })
}

function renderProducts(path, quotes) {
  vi.stubGlobal('fetch', (url, options) => {
    if (String(url).includes('/api/auth/me')) return jsonResponse(me)
    if (String(url).includes('/api/apps')) return jsonResponse({ apps: [] })
    if (String(url).includes('/api/me/quotes') && options?.method === 'PUT') {
      return jsonResponse({ ok: true })
    }
    if (String(url).includes('/api/me/quotes')) return jsonResponse({ quotes })
    return jsonResponse({})
  })
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <Products />
      </SessionProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  delete Element.prototype.scrollIntoView
  document.body.innerHTML = ''
})

describe('Products quotation resume', () => {
  it('opens an unfinished quotation from the profile continue link', async () => {
    renderProducts('/products?quote=website', [
      {
        id: 'q1',
        serviceId: 'website',
        status: 'in_progress',
        quote: null,
        progress: {
          stepIndex: 1,
          clientType: 'individual',
          answers: { timeline: 'Flexible' },
          addonIds: [],
          addonOptions: {},
        },
      },
    ])

    expect(await screen.findByRole('dialog', { name: 'Get quotation for Website' })).toBeTruthy()
    expect(await screen.findByRole('list', { name: 'Step 2 of 3: Details' })).toBeTruthy()
    expect(screen.getByLabelText(/^timeline$/i).value).toBe('Flexible')
  })

  it('resumes the saved step when Get quotation is clicked again', async () => {
    renderProducts('/products', [
      {
        id: 'q1',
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
    ])

    fireEvent.click(await screen.findByRole('button', { name: 'Get quotation for Website' }))
    expect(await screen.findByText('Who is this for?')).toBeTruthy()
    await waitFor(() =>
      expect(screen.getByRole('list', { name: 'Step 1 of 3: Client' })).toBeTruthy(),
    )
  })
})
