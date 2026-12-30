import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../../context/SessionContext'
import QuoteWizard from './QuoteWizard'

vi.mock('../../lib/downloadQuotePdf', () => ({
  downloadQuotePdf: vi.fn(() => Promise.resolve()),
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderWizard() {
  return render(
    <SessionProvider>
      <QuoteWizard serviceId="website" onClose={() => {}} />
    </SessionProvider>,
  )
}

describe('QuoteWizard', () => {
  it('shows organization fields when organization is selected', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          text: async () => '',
        }),
      ),
    )
    renderWizard()
    fireEvent.click(screen.getByRole('button', { name: /organization/i }))
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))

    expect(screen.getByLabelText(/organization name/i)).toBeTruthy()
    expect(screen.getByLabelText(/number of users/i)).toBeTruthy()
    expect(screen.queryByLabelText(/^timeline$/i)).toBeNull()
  })

  it('shows individual timeline when individual is selected', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 401,
          text: async () => '',
        }),
      ),
    )
    renderWizard()
    fireEvent.click(screen.getByRole('button', { name: /^individual/i }))
    fireEvent.click(screen.getByRole('button', { name: /continue/i }))

    expect(screen.getByLabelText(/^timeline$/i)).toBeTruthy()
    expect(screen.queryByLabelText(/organization name/i)).toBeNull()
  })
})