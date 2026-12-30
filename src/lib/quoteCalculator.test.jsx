import { describe, expect, it } from 'vitest'
import { buildQuote, formatQuoteEmailBody, makeQuoteReference } from './quoteCalculator'

describe('quoteCalculator', () => {
  it('builds a base quote for an individual', () => {
    const quote = buildQuote({
      serviceId: 'website',
      clientType: 'individual',
      answers: { timeline: 'Flexible', budgetBand: 'Undecided' },
      selectedAddonIds: [],
      reference: 'HS-TEST',
    })
    expect(quote.totalMin).toBe(150_000)
    expect(quote.totalMax).toBe(450_000)
    expect(quote.lineItems).toHaveLength(1)
  })

  it('applies rush multiplier and addons', () => {
    const quote = buildQuote({
      serviceId: 'website',
      clientType: 'individual',
      answers: { timeline: 'As soon as possible', budgetBand: 'Undecided' },
      selectedAddonIds: ['admin'],
      reference: 'HS-TEST',
    })
    expect(quote.totalMin).toBeGreaterThan(150_000)
    expect(quote.lineItems).toHaveLength(2)
  })

  it('scales organization factors', () => {
    const quote = buildQuote({
      serviceId: 'web-app',
      clientType: 'organization',
      answers: {
        companyName: 'Acme Ltd',
        userCount: '51–200 users',
        startDate: '2026-03-01',
        integrations: 'Several systems',
        compliance: 'Regulated industry (health, finance, legal)',
      },
      selectedAddonIds: [],
      reference: 'HS-TEST',
    })
    expect(quote.totalMin).toBeGreaterThan(400_000)
    expect(quote.assumptions.some((a) => a.includes('Acme Ltd'))).toBe(true)
  })

  it('ignores addons not allowed for a service', () => {
    const quote = buildQuote({
      serviceId: 'integrations',
      clientType: 'individual',
      answers: { timeline: 'Flexible', budgetBand: 'Undecided' },
      selectedAddonIds: ['payments', 'maintenance'],
      reference: 'HS-TEST',
    })
    expect(quote.selectedAddonIds).toEqual(['maintenance'])
    expect(quote.lineItems).toHaveLength(2)
  })

  it('formats email body with reference', () => {
    const quote = buildQuote({
      serviceId: 'website',
      clientType: 'individual',
      answers: { timeline: 'Flexible', budgetBand: 'Undecided' },
      selectedAddonIds: [],
      reference: 'HS-REF',
    })
    const body = formatQuoteEmailBody(quote)
    expect(body).toContain('HS-REF')
    expect(body).toContain('Website')
  })

  it('makeQuoteReference uses HS prefix', () => {
    expect(makeQuoteReference(new Date('2026-01-02T12:00:00Z'))).toMatch(/^HS-20260102-/)
  })
})