import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { customServices } from '../../data/customServices'
import CustomServiceList from './CustomServiceList'

afterEach(cleanup)

describe('CustomServiceList', () => {
  it('opens a quote for each service', () => {
    const onGetQuote = vi.fn()
    render(<CustomServiceList onGetQuote={onGetQuote} />)

    for (const service of customServices) {
      fireEvent.click(screen.getByRole('button', { name: `Get quotation for ${service.title}` }))
      expect(onGetQuote).toHaveBeenLastCalledWith(service.id)
    }
  })

  it('keeps at most one row expanded at a time', () => {
    render(<CustomServiceList onGetQuote={() => {}} />)
    const [first, second] = customServices
    const toggle = (service) => screen.getByRole('button', { name: service.title })
    const details = (service) => document.getElementById(toggle(service).getAttribute('aria-controls'))

    expect(details(first).hidden).toBe(true)

    fireEvent.click(toggle(first))
    expect(toggle(first).getAttribute('aria-expanded')).toBe('true')
    expect(details(first).hidden).toBe(false)

    fireEvent.click(toggle(second))
    expect(toggle(first).getAttribute('aria-expanded')).toBe('false')
    expect(details(first).hidden).toBe(true)
    expect(toggle(second).getAttribute('aria-expanded')).toBe('true')
    expect(details(second).hidden).toBe(false)

    fireEvent.click(toggle(second))
    expect(toggle(second).getAttribute('aria-expanded')).toBe('false')
    expect(details(second).hidden).toBe(true)
    expect(details(first).hidden).toBe(true)
  })
})
