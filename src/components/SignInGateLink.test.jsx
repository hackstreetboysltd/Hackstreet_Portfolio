import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../context/SessionContext'
import SignInGateLink from './SignInGateLink'

vi.mock('../lib/motion', () => ({
  getLenis: () => null,
  prefersReducedMotion: () => true,
}))

function jsonResponse(body, ok = true) {
  const payload = JSON.stringify(body)
  return Promise.resolve({
    ok,
    status: ok ? 200 : 401,
    text: async () => payload,
  })
}

function renderGate() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <SessionProvider>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <p>Home page</p>
                <SignInGateLink to="/products">Go to products</SignInGateLink>
              </>
            }
          />
          <Route path="/products" element={<p>Products catalog</p>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('SignInGateLink', () => {
  it('opens sign-in modal without navigating when logged out', async () => {
    vi.stubGlobal('fetch', (url) => {
      if (String(url).includes('/api/auth/me')) {
        return jsonResponse({ type: 'unauthorized' }, false)
      }
      return jsonResponse({ ok: true })
    })

    renderGate()
    await screen.findByText('Home page')

    fireEvent.click(screen.getByRole('link', { name: 'Go to products' }))

    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy()
    expect(screen.getByText('Home page')).toBeTruthy()
    expect(screen.queryByText('Products catalog')).toBeNull()
  })
})