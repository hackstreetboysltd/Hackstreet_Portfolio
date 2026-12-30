import { describe, expect, it } from 'vitest'
import {
  addonsForService,
  customServices,
  getCustomService,
  individualTimelineOptions,
} from '../data/customServices'
import {
  QUOTE_REFERENCE_PATTERN,
  buildQuote,
  capLineItems,
  formatQuoteEmailBody,
  makeQuoteReference,
  quoteSelections,
} from './quoteCalculator'

describe('quoteCalculator', () => {
  it('builds a base quote for an individual', () => {
    const quote = buildQuote({
      serviceId: 'website',
      clientType: 'individual',
      answers: { timeline: 'Flexible' },
      selectedAddonIds: [],
      reference: 'HS-TEST',
    })
    expect(quote.totalMin).toBe(15_000)
    expect(quote.totalMax).toBe(30_000)
    expect(quote.answers.budgetBand).toBe('Under KES 100,000')
    expect(quote.lineItems).toHaveLength(1)
  })

  it('applies rush multiplier and addons', () => {
    const quote = buildQuote({
      serviceId: 'website',
      clientType: 'individual',
      answers: { timeline: 'Within 1 month' },
      selectedAddonIds: ['admin'],
      reference: 'HS-TEST',
    })
    expect(quote.lineItems[0].min).toBe(18_000)
    expect(quote.totalMin).toBe(21_000)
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
      answers: { timeline: 'Flexible' },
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
      answers: { timeline: 'Flexible' },
      selectedAddonIds: [],
      reference: 'HS-REF',
    })
    const body = formatQuoteEmailBody(quote)
    expect(body).toContain('HS-REF')
    expect(body).toContain('Website')
  })

  it('keeps every individual quote under KES 100,000', () => {
    for (const service of customServices) {
      for (const timeline of individualTimelineOptions) {
        const quote = buildQuote({
          serviceId: service.id,
          clientType: 'individual',
          answers: { timeline },
          selectedAddonIds: service.addonIds,
        })
        expect(quote.totalMax).toBeLessThan(100_000)
        expect(quote.lineItems.reduce((sum, item) => sum + item.max, 0)).toBe(quote.totalMax)
      }
    }
  })

  it('scales line items down to the cap', () => {
    const capped = capLineItems([{ min: 50_000, max: 100_000 }, { min: 20_000, max: 100_000 }], 99_000)
    expect(capped.reduce((sum, item) => sum + item.max, 0)).toBeLessThanOrEqual(99_000)
  })

  it('drops answers that belong to the other client type', () => {
    const quote = buildQuote({
      serviceId: 'website',
      clientType: 'individual',
      answers: { timeline: 'Flexible', companyName: 'Acme' },
      selectedAddonIds: [],
    })
    expect(quoteSelections(quote)).toEqual([
      { label: 'Timeline', value: 'Flexible' },
      { label: 'Budget', value: 'Under KES 100,000' },
    ])
  })

  it('offers notifications to organizations only', () => {
    const service = getCustomService('web-app')
    const org = addonsForService(service, 'organization').map((a) => a.id)
    const solo = addonsForService(service, 'individual').map((a) => a.id)
    expect(org).toContain('notifications')
    expect(org).not.toContain('integrations')
    expect(solo).toContain('integrations')
    expect(solo).not.toContain('notifications')
  })

  it('prices organization sub-options', () => {
    const quote = buildQuote({
      serviceId: 'web-app',
      clientType: 'organization',
      answers: { companyName: 'Acme', userCount: '1–10 users' },
      selectedAddonIds: ['payments', 'notifications'],
      addonOptions: { payments: ['Bank', 'M-Pesa'], notifications: ['Email', 'SMS', 'Fax'] },
    })
    expect(quote.lineItems[1]).toMatchObject({ min: 105_000, max: 260_000, options: ['M-Pesa', 'Bank'] })
    expect(quote.lineItems[2]).toMatchObject({ min: 30_000, max: 90_000, options: ['Email', 'SMS'] })
    expect(formatQuoteEmailBody(quote)).toContain('Payments (M-Pesa, Bank)')
  })

  it('ignores a sub-option add-on with nothing chosen', () => {
    const quote = buildQuote({
      serviceId: 'web-app',
      clientType: 'organization',
      answers: {},
      selectedAddonIds: ['payments'],
    })
    expect(quote.selectedAddonIds).toEqual([])
  })

  it('makeQuoteReference uses HS prefix', () => {
    expect(makeQuoteReference(new Date('2026-01-02T12:00:00Z'))).toMatch(QUOTE_REFERENCE_PATTERN)
    expect(makeQuoteReference(new Date('2026-01-02T12:00:00Z'))).toMatch(/^HS-20260102-/)
  })
})