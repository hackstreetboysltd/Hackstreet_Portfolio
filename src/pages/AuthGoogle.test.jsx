import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { storeGooglePending } from '../auth/googlePkce'
import { SessionProvider } from '../context/SessionContext'
import AuthGoogle, { resetOauthCompletingKeysForTests } from './AuthGoogle'

const me = {
  id: 'u1',
  email: 'user@example.com',
  displayName: 'User',
  isStaff: false,
}

function renderAuth(entry) {
  return render(
    <StrictMode>
      <MemoryRouter initialEntries={[entry]}>
        <SessionProvider>
          <Routes>
            <Route path="/auth/google" element={<AuthGoogle />} />
            <Route path="/products" element={<p>Products home</p>} />
          </Routes>
        </SessionProvider>
      </MemoryRouter>
    </StrictMode>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  resetOauthCompletingKeysForTests()
})

describe('AuthGoogle', () => {
  it('shows Signing you in… while completing OAuth', () => {
    const state = 'a'.repeat(64)
    storeGooglePending({
      state,
      verifier: 'v'.repeat(43),
      nextPath: '/products',
    })
    vi.stubGlobal('fetch', () => new Promise(() => {}))
    renderAuth(`/auth/google?code=auth-code-value&state=${state}`)
    expect(screen.getByRole('status').textContent).toMatch(/Signing you in/i)
  })

  it('POSTs the callback once under React StrictMode', async () => {
    const state = 'p'.repeat(64)
    storeGooglePending({
      state,
      verifier: 'v'.repeat(43),
      nextPath: '/products',
    })
    const fetchMock = vi.fn((url, init) =>
      Promise.resolve({
        ok: true,
        status: 200,
        text: async () => JSON.stringify(me),
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderAuth(`/auth/google?code=auth-code-value&state=${state}`)
    await waitFor(() => expect(screen.getByText('Products home')).toBeTruthy())

    const postCalls = fetchMock.mock.calls.filter(
      ([url, init]) =>
        String(url).includes('/api/auth/google/callback') && init?.method === 'POST',
    )
    expect(postCalls).toHaveLength(1)
  })
})