import {
  QUOTE_VALIDITY_DAYS,
  addonsForIds,
  getCustomService,
} from '../data/customServices'
import { companyEmail } from './email'

const RUSH_MULTIPLIER = 1.22
const USER_COUNT_FACTORS = {
  '1–10 users': 1,
  '11–50 users': 1.12,
  '51–200 users': 1.28,
  '201–1,000 users': 1.45,
  'More than 1,000 users': 1.65,
}
const INTEGRATION_FACTORS = {
  'None planned': 1,
  'One external system': 1.08,
  'Several systems': 1.18,
  'Legacy system with limited APIs': 1.28,
}
const COMPLIANCE_FACTORS = {
  None: 1,
  'Data residency in Kenya': 1.06,
  'Audit logs and access reviews': 1.1,
  'Regulated industry (health, finance, legal)': 1.2,
}
const TIMELINE_FACTORS = {
  Flexible: 1,
  'Within 3 months': 1.05,
  'Within 6 weeks': 1.12,
  'As soon as possible': RUSH_MULTIPLIER,
}

function roundKes(n) {
  return Math.round(n / 1000) * 1000
}

function addRange(min, max, deltaMin, deltaMax) {
  return { min: min + deltaMin, max: max + deltaMax }
}

function scaleRange(min, max, factor) {
  return { min: roundKes(min * factor), max: roundKes(max * factor) }
}

/**
 * @typedef {Object} QuoteLineItem
 * @property {string} label
 * @property {number} min
 * @property {number} max
 * @property {string} [note]
 */

/**
 * @param {Object} input
 * @param {string} input.serviceId
 * @param {'individual' | 'organization'} input.clientType
 * @param {Record<string, string>} input.answers
 * @param {string[]} input.selectedAddonIds
 * @param {string} [input.reference]
 */
export function buildQuote({ serviceId, clientType, answers, selectedAddonIds, reference }) {
  const service = getCustomService(serviceId)
  if (!service) {
    throw new Error('Unknown service.')
  }

  /** @type {QuoteLineItem[]} */
  const lineItems = [
    {
      label: service.title,
      min: service.baseMin,
      max: service.baseMax,
      note: service.timelineHint,
    },
  ]

  let factor = 1
  const assumptions = [
    'Indicative range based on your selections; final pricing follows discovery.',
    `Timeline guide for ${service.title}: ${service.timelineHint}.`,
  ]

  if (clientType === 'individual') {
    const timeline = answers.timeline || 'Flexible'
    factor *= TIMELINE_FACTORS[timeline] ?? 1
    if (timeline === 'As soon as possible') {
      assumptions.push('Expedited timeline includes a rush adjustment.')
    }
    const budget = answers.budgetBand || 'Undecided'
    if (budget !== 'Undecided') {
      assumptions.push(`Stated budget band: ${budget}.`)
    }
  } else {
    const users = answers.userCount || '1–10 users'
    factor *= USER_COUNT_FACTORS[users] ?? 1
    assumptions.push(`Expected users: ${users}.`)

    const integrations = answers.integrations || 'None planned'
    factor *= INTEGRATION_FACTORS[integrations] ?? 1
    if (integrations !== 'None planned') {
      assumptions.push(`Integrations: ${integrations}.`)
    }

    const compliance = answers.compliance || 'None'
    factor *= COMPLIANCE_FACTORS[compliance] ?? 1
    if (compliance !== 'None') {
      assumptions.push(`Compliance: ${compliance}.`)
    }

    if (answers.startDate) {
      assumptions.push(`Target go-live / start: ${answers.startDate}.`)
    }
    if (answers.companyName?.trim()) {
      assumptions.push(`Organization: ${answers.companyName.trim()}.`)
    }
  }

  const baseScaled = scaleRange(service.baseMin, service.baseMax, factor)
  lineItems[0] = { ...lineItems[0], min: baseScaled.min, max: baseScaled.max }

  let totalMin = baseScaled.min
  let totalMax = baseScaled.max

  const allowedAddons = new Set(service.addonIds)
  const addons = addonsForIds(selectedAddonIds.filter((id) => allowedAddons.has(id)))
  for (const addon of addons) {
    lineItems.push({
      label: addon.label,
      min: addon.min,
      max: addon.max,
      note: addon.description,
    })
    const next = addRange(totalMin, totalMax, addon.min, addon.max)
    totalMin = next.min
    totalMax = next.max
  }

  const issuedAt = new Date()
  const validUntil = new Date(issuedAt)
  validUntil.setDate(validUntil.getDate() + QUOTE_VALIDITY_DAYS)

  return {
    reference: reference || makeQuoteReference(issuedAt),
    serviceId: service.id,
    serviceTitle: service.title,
    clientType,
    answers: { ...answers },
    selectedAddonIds: addons.map((a) => a.id),
    lineItems,
    totalMin,
    totalMax,
    currency: 'KES',
    issuedAt: issuedAt.toISOString(),
    validUntil: validUntil.toISOString(),
    validityDays: QUOTE_VALIDITY_DAYS,
    assumptions,
    contactEmail: companyEmail,
    paymentTerms:
      '50% on agreement, 40% at beta / UAT, 10% on go-live unless otherwise stated in the statement of work.',
  }
}

export function makeQuoteReference(date = new Date()) {
  const stamp = date.toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `HS-${stamp}-${rand}`
}

/**
 * @param {ReturnType<typeof buildQuote>} quote
 */
export function formatQuoteEmailBody(quote) {
  const lines = [
    `Quote reference: ${quote.reference}`,
    `Service: ${quote.serviceTitle}`,
    `Client type: ${quote.clientType}`,
    `Indicative range: KES ${quote.totalMin.toLocaleString()} – ${quote.totalMax.toLocaleString()}`,
    '',
    'Line items:',
    ...quote.lineItems.map(
      (item) =>
        `- ${item.label}: KES ${item.min.toLocaleString()} – ${item.max.toLocaleString()}${
          item.note ? ` (${item.note})` : ''
        }`,
    ),
    '',
    'Answers:',
    ...Object.entries(quote.answers)
      .filter(([, v]) => v)
      .map(([k, v]) => `- ${k}: ${v}`),
    '',
    `Valid until: ${quote.validUntil.slice(0, 10)}`,
    'Please attach or resend the PDF if the client needs a copy in writing.',
  ]
  return lines.join('\n')
}