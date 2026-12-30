import {
  INDIVIDUAL_BUDGET,
  QUOTE_VALIDITY_DAYS,
  addonsForService,
  getCustomService,
} from '../data/customServices.js'

// Shared by the browser and the API, so this module must stay free of Vite-only APIs.

export const DEFAULT_COMPANY_EMAIL = 'hello@hackstreetboys.com'
export const QUOTE_REFERENCE_PATTERN = /^HS-\d{8}-[A-Z0-9]{4}$/
export const INDIVIDUAL_TOTAL_CAP = 99_000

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
  'Within 1 month': RUSH_MULTIPLIER,
  'Within 2 months': 1.12,
  'Within 3 months': 1.05,
}

const ANSWER_LABELS = {
  timeline: 'Timeline',
  budgetBand: 'Budget',
  companyName: 'Organization',
  userCount: 'Number of users',
  startDate: 'Target start or go-live',
  integrations: 'Integrations',
  compliance: 'Compliance needs',
}

function roundKes(n) {
  return Math.round(n / 1000) * 1000
}

function scaleRange(min, max, factor) {
  return { min: roundKes(min * factor), max: roundKes(max * factor) }
}

function knownOption(table, value, fallback) {
  return typeof value === 'string' && Object.hasOwn(table, value) ? value : fallback
}

function formatKesRange(min, max) {
  return `KES ${min.toLocaleString('en-US')} – ${max.toLocaleString('en-US')}`
}

/**
 * Scales line items down so the total never exceeds `cap`.
 * @param {{ min: number, max: number }[]} lineItems
 * @param {number} cap
 */
export function capLineItems(lineItems, cap) {
  const totalMax = lineItems.reduce((sum, item) => sum + item.max, 0)
  if (totalMax <= cap) return lineItems
  const ratio = cap / totalMax
  const shrink = (n) => Math.floor((n * ratio) / 1000) * 1000
  return lineItems.map((item) => ({ ...item, min: shrink(item.min), max: shrink(item.max) }))
}

function normalizeAnswers(clientType, answers) {
  if (clientType === 'individual') {
    return {
      timeline: knownOption(TIMELINE_FACTORS, answers.timeline, 'Flexible'),
      budgetBand: INDIVIDUAL_BUDGET,
    }
  }
  const normalized = {}
  const companyName = (answers.companyName || '').trim()
  if (companyName) normalized.companyName = companyName
  normalized.userCount = knownOption(USER_COUNT_FACTORS, answers.userCount, '1–10 users')
  if (/^\d{4}-\d{2}-\d{2}$/.test(answers.startDate || '')) normalized.startDate = answers.startDate
  normalized.integrations = knownOption(INTEGRATION_FACTORS, answers.integrations, 'None planned')
  normalized.compliance = knownOption(COMPLIANCE_FACTORS, answers.compliance, 'None')
  return normalized
}

/**
 * @typedef {Object} QuoteLineItem
 * @property {string} label
 * @property {number} min
 * @property {number} max
 * @property {string} [note]
 * @property {string[]} [options]
 */

/**
 * @param {Object} input
 * @param {string} input.serviceId
 * @param {'individual' | 'organization'} input.clientType
 * @param {Record<string, string>} input.answers
 * @param {string[]} input.selectedAddonIds
 * @param {Record<string, string[]>} [input.addonOptions]
 * @param {string} [input.reference]
 * @param {string} [input.contactEmail]
 */
export function buildQuote({
  serviceId,
  clientType,
  answers,
  selectedAddonIds,
  addonOptions = {},
  reference,
  contactEmail = DEFAULT_COMPANY_EMAIL,
}) {
  const service = getCustomService(serviceId)
  if (!service) {
    throw new Error('Unknown service.')
  }

  const isIndividual = clientType === 'individual'
  const clean = normalizeAnswers(clientType, answers)
  let factor = 1
  const assumptions = [
    'Indicative range based on your selections; final pricing follows discovery.',
    `Timeline guide for ${service.title}: ${service.timelineHint}.`,
  ]

  if (isIndividual) {
    factor *= TIMELINE_FACTORS[clean.timeline]
    if (clean.timeline === 'Within 1 month') {
      assumptions.push('Delivery within 1 month includes a rush adjustment.')
    }
    assumptions.push(`Budget: ${INDIVIDUAL_BUDGET}, including add-ons.`)
  } else {
    factor *= USER_COUNT_FACTORS[clean.userCount]
    assumptions.push(`Expected users: ${clean.userCount}.`)

    factor *= INTEGRATION_FACTORS[clean.integrations]
    if (clean.integrations !== 'None planned') {
      assumptions.push(`Integrations: ${clean.integrations}.`)
    }

    factor *= COMPLIANCE_FACTORS[clean.compliance]
    if (clean.compliance !== 'None') {
      assumptions.push(`Compliance: ${clean.compliance}.`)
    }

    if (clean.startDate) {
      assumptions.push(`Target go-live / start: ${clean.startDate}.`)
    }
    if (clean.companyName) {
      assumptions.push(`Organization: ${clean.companyName}.`)
    }
  }

  const base = isIndividual
    ? scaleRange(service.individualMin, service.individualMax, factor)
    : scaleRange(service.baseMin, service.baseMax, factor)

  /** @type {QuoteLineItem[]} */
  let lineItems = [{ label: service.title, ...base, note: service.timelineHint }]

  const chosenIds = []
  const chosenOptions = {}
  for (const addon of addonsForService(service, clientType)) {
    if (!selectedAddonIds.includes(addon.id)) continue
    if (!addon.options) {
      chosenIds.push(addon.id)
      lineItems.push({ label: addon.label, min: addon.min, max: addon.max, note: addon.description })
      continue
    }
    const picked = addon.options.filter((option) => addonOptions[addon.id]?.includes(option))
    if (!picked.length) continue
    const extra = picked.length - 1
    chosenIds.push(addon.id)
    chosenOptions[addon.id] = picked
    lineItems.push({
      label: addon.label,
      min: addon.min + extra * addon.extraMin,
      max: addon.max + extra * addon.extraMax,
      options: picked,
    })
  }

  if (isIndividual) lineItems = capLineItems(lineItems, INDIVIDUAL_TOTAL_CAP)
  const totalMin = lineItems.reduce((sum, item) => sum + item.min, 0)
  const totalMax = lineItems.reduce((sum, item) => sum + item.max, 0)

  const issuedAt = new Date()
  const validUntil = new Date(issuedAt)
  validUntil.setDate(validUntil.getDate() + QUOTE_VALIDITY_DAYS)

  return {
    reference: reference || makeQuoteReference(issuedAt),
    serviceId: service.id,
    serviceTitle: service.title,
    clientType,
    answers: clean,
    selectedAddonIds: chosenIds,
    addonOptions: chosenOptions,
    lineItems,
    totalMin,
    totalMax,
    currency: 'KES',
    issuedAt: issuedAt.toISOString(),
    validUntil: validUntil.toISOString(),
    validityDays: QUOTE_VALIDITY_DAYS,
    assumptions,
    contactEmail,
    paymentTerms:
      '50% on agreement, 40% at beta / UAT, 10% on go-live unless otherwise stated in the statement of work.',
  }
}

/** The normalized choices behind a quote; equal inputs always price the same. */
export function quoteInput(quote) {
  return {
    serviceId: quote.serviceId,
    clientType: quote.clientType,
    answers: quote.answers,
    selectedAddonIds: quote.selectedAddonIds,
    addonOptions: quote.addonOptions,
  }
}

export function makeQuoteReference(date = new Date()) {
  const stamp = date.toISOString().slice(0, 10).replace(/-/g, '')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0')
  return `HS-${stamp}-${rand}`
}

export function quoteLineLabel(item) {
  return item.options?.length ? `${item.label} (${item.options.join(', ')})` : item.label
}

/** @returns {{ label: string, value: string }[]} */
export function quoteSelections(quote) {
  return Object.entries(quote.answers)
    .filter(([, value]) => value)
    .map(([key, value]) => ({ label: ANSWER_LABELS[key] || key, value }))
}

export function formatQuoteTotal(quote) {
  return formatKesRange(quote.totalMin, quote.totalMax)
}

/**
 * @param {ReturnType<typeof buildQuote>} quote
 */
export function formatQuoteEmailBody(quote) {
  const lines = [
    `Quote reference: ${quote.reference}`,
    `Service: ${quote.serviceTitle}`,
    `Client type: ${quote.clientType === 'organization' ? 'Organization' : 'Individual'}`,
    `Indicative range: ${formatQuoteTotal(quote)}`,
    `Issued: ${quote.issuedAt.slice(0, 10)}`,
    `Valid until: ${quote.validUntil.slice(0, 10)}`,
    '',
    'Line items:',
    ...quote.lineItems.map(
      (item) =>
        `- ${quoteLineLabel(item)}: ${formatKesRange(item.min, item.max)}${
          item.note ? ` (${item.note})` : ''
        }`,
    ),
    '',
    'Selections:',
    ...quoteSelections(quote).map(({ label, value }) => `- ${label}: ${value}`),
    '',
    'Assumptions:',
    ...quote.assumptions.map((line) => `- ${line}`),
    '',
    'Payment terms:',
    quote.paymentTerms,
  ]
  return lines.join('\n')
}
