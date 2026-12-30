import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../context/SessionContext'
import Profile from './Profile'

const me = {
  id: 'u1',
  email: 'pat@example.com',
  displayName: 'Pat',
  isStaff: false,
}

function jsonResponse(body, ok = true) {
  const payload = JSON.stringify(body)
  return Promise.resolve({
    ok,
    status: ok ? 200 : 401,
    text: async () => payload,
  })
}

function renderProfile() {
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
})

describe('Profile', () => {
  it('shows Google account details and Apps tab', async () => {
    vi.stubGlobal('fetch', (url) => {
      if (String(url).includes('/api/auth/me')) {
        return jsonResponse(me)
      }
      if (String(url).includes('/api/me/entitlements')) {
        return jsonResponse({ entitlements: [] })
      }
      if (String(url).includes('/api/auth/logout')) {
        return jsonResponse({ ok: true })
      }
      return jsonResponse({})
    })

    renderProfile()

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Pat' })).toBeTruthy()
    })
    expect(document.getElementById('prof-email')?.textContent).toBe('pat@example.com')

    fireEvent.click(screen.getByRole('tab', { name: 'Apps' }))
    expect(screen.getByText(/have not purchased any software/i)).toBeTruthy()
  })
})