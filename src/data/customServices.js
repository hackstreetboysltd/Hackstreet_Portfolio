/** @typedef {'individual' | 'organization'} ClientType */

/**
 * @typedef {Object} CustomService
 * @property {string} id
 * @property {string} title
 * @property {string} summary
 * @property {string} image
 * @property {string} imageAlt
 * @property {number} baseMin
 * @property {number} baseMax
 * @property {number} individualMin
 * @property {number} individualMax
 * @property {string} timelineHint
 * @property {[number, number]} timelineWeeks
 * @property {string[]} includes
 * @property {string[]} addonIds
 */

/**
 * @typedef {Object} QuoteAddon
 * @property {string} id
 * @property {string} label
 * @property {string} description
 * @property {number} min
 * @property {number} max
 * @property {string[]} [options] Sub-options; `min`/`max` then cover the first one.
 * @property {number} [extraMin] Added for each further sub-option.
 * @property {number} [extraMax]
 */

/** @type {QuoteAddon[]} */
export const quoteAddons = [
  {
    id: 'auth',
    label: 'Authentication & roles',
    description: 'Sign-in, profiles, and role-based access',
    min: 45_000,
    max: 120_000,
  },
  {
    id: 'payments',
    label: 'Payments',
    description: 'M-Pesa, cards, or invoicing flows',
    min: 80_000,
    max: 200_000,
  },
  {
    id: 'admin',
    label: 'Admin / CMS',
    description: 'Back-office to manage content or records',
    min: 50_000,
    max: 140_000,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    description: 'Alerts by email, SMS, WhatsApp, or push',
    min: 15_000,
    max: 45_000,
    options: ['Email', 'SMS', 'WhatsApp', 'Push'],
    extraMin: 15_000,
    extraMax: 45_000,
  },
  {
    id: 'integrations',
    label: 'Third-party integrations',
    description: 'APIs, webhooks, or legacy system sync',
    min: 60_000,
    max: 180_000,
  },
  {
    id: 'maintenance',
    label: 'Maintenance (6 months)',
    description: 'Hosting oversight, patches, and minor fixes',
    min: 90_000,
    max: 180_000,
  },
]

/** Organization-only overrides for add-ons shared with individuals. */
const organizationAddonOverrides = {
  payments: {
    description: 'M-Pesa, bank, card, or Airtel Money payments',
    options: ['M-Pesa', 'Bank', 'Card', 'Airtel Money'],
    extraMin: 25_000,
    extraMax: 60_000,
  },
}

export const INDIVIDUAL_ADDON_PRICE = { min: 3_000, max: 8_000 }

/** @type {CustomService[]} */
export const customServices = [
  {
    id: 'website',
    title: 'Website',
    summary: 'A site that shows what you do and helps people find you.',
    image: '/images/home-software.jpg',
    imageAlt: 'Laptop showing a website layout',
    baseMin: 150_000,
    baseMax: 450_000,
    individualMin: 15_000,
    individualMax: 30_000,
    timelineHint: '4–6 weeks',
    timelineWeeks: [4, 6],
    includes: [
      'A plan and design for each page',
      'Edit your main pages yourself',
      'Looks good on phones, tablets, and computers',
    ],
    addonIds: ['admin', 'integrations', 'maintenance'],
  },
  {
    id: 'web-app',
    title: 'Online app',
    summary: 'An app people sign in to and use in their browser.',
    image: '/images/card-digital-apps-marketplace.jpg',
    imageAlt: 'Application interface on a screen',
    baseMin: 400_000,
    baseMax: 1_200_000,
    individualMin: 30_000,
    individualMax: 45_000,
    timelineHint: '8–14 weeks',
    timelineWeeks: [8, 14],
    includes: [
      'Easy-to-use screens, designed and built',
      'A safe place to store your information',
      'Set up and ready for people to use',
    ],
    addonIds: ['auth', 'payments', 'admin', 'integrations', 'maintenance'],
  },
  {
    id: 'mobile-app',
    title: 'Mobile app',
    summary: 'An app for iPhone, Android, or both.',
    image: '/images/suite-marketplace.jpg',
    imageAlt: 'Mobile devices with an app preview',
    baseMin: 500_000,
    baseMax: 1_500_000,
    individualMin: 35_000,
    individualMax: 45_000,
    timelineHint: '10–16 weeks',
    timelineWeeks: [10, 16],
    includes: [
      'Ready to submit to the app stores',
      'The main screens, easy to move between',
      'Information stays up to date across devices',
    ],
    addonIds: ['auth', 'payments', 'integrations', 'maintenance'],
  },
  {
    id: 'internal-system',
    title: 'Business system',
    summary: 'Replace spreadsheets with one place to run your work.',
    image: '/images/card-team-operations-portal.jpg',
    imageAlt: 'Team operations dashboard',
    baseMin: 350_000,
    baseMax: 1_000_000,
    individualMin: 25_000,
    individualMax: 40_000,
    timelineHint: '6–12 weeks',
    timelineWeeks: [6, 12],
    includes: [
      'Each person sees the tasks meant for them',
      'Clear reports on how work is going',
      'Download your records and see who changed what',
    ],
    addonIds: ['auth', 'admin', 'integrations', 'maintenance'],
  },
  {
    id: 'integrations',
    title: 'Connected systems',
    summary: 'Make the tools you use share information automatically.',
    image: '/images/home-channel.jpg',
    imageAlt: 'Connected systems illustration',
    baseMin: 120_000,
    baseMax: 400_000,
    individualMin: 12_000,
    individualMax: 25_000,
    timelineHint: '3–8 weeks',
    timelineWeeks: [3, 8],
    includes: [
      'A clear plan of how your tools will connect',
      'A secure link between your tools',
      'Alerts if something stops working',
    ],
    addonIds: ['maintenance'],
  },
  {
    id: 'rollout-support',
    title: 'Launch & support',
    summary: "Help getting started and support once you're live.",
    image: '/images/collaborate.jpg',
    imageAlt: 'Workspace ready for rollout',
    baseMin: 100_000,
    baseMax: 300_000,
    individualMin: 10_000,
    individualMax: 20_000,
    timelineHint: '2–4 weeks to start',
    timelineWeeks: [2, 4],
    includes: [
      'A step-by-step guide for launching',
      'A training session for your team',
      'Agreed times for how fast we respond',
    ],
    addonIds: ['maintenance'],
  },
]

export const QUOTE_VALIDITY_DAYS = 14

export const clientTypeOptions = [
  { id: 'individual', label: 'Individual', hint: 'Personal or freelance project' },
  { id: 'organization', label: 'Organization', hint: 'Company, NGO, or institution' },
]

export const individualTimelineOptions = [
  'Flexible',
  'Within 1 month',
  'Within 2 months',
  'Within 3 months',
]

export const INDIVIDUAL_BUDGET = 'Under KES 100,000'

export const organizationUserCountOptions = [
  '1–10 users',
  '11–50 users',
  '51–200 users',
  '201–1,000 users',
  'More than 1,000 users',
]

export const organizationIntegrationOptions = [
  'None planned',
  'One external system',
  'Several systems',
  'Legacy system with limited APIs',
]

export const organizationComplianceOptions = [
  'None',
  'Data residency in Kenya',
  'Audit logs and access reviews',
  'Regulated industry (health, finance, legal)',
]

/**
 * @param {string} id
 * @returns {CustomService | undefined}
 */
export function getCustomService(id) {
  return customServices.find((service) => service.id === id)
}

/**
 * Add-ons offered for a service, priced for the given client type.
 * @param {CustomService} service
 * @param {ClientType} clientType
 * @returns {QuoteAddon[]}
 */
export function addonsForService(service, clientType) {
  const isIndividual = clientType === 'individual'
  const ids = new Set(
    service.addonIds.map((id) => (!isIndividual && id === 'integrations' ? 'notifications' : id)),
  )
  return quoteAddons
    .filter((addon) => ids.has(addon.id))
    .map((addon) =>
      isIndividual
        ? { ...addon, ...INDIVIDUAL_ADDON_PRICE }
        : { ...addon, ...organizationAddonOverrides[addon.id] },
    )
}
