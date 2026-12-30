import type { Config } from './config.js'
import { DEFAULT_COMPANY_EMAIL } from '../../src/lib/quoteCalculator.js'

const EMAILJS_SEND_URL = 'https://api.emailjs.com/api/v1.0/email/send'
const SEND_TIMEOUT_MS = 8_000
// EmailJS accepts about one request per second.
const RATE_LIMIT_RETRY_MS = 1_200

export type EmailMessage = {
  toEmail: string
  replyTo?: string
  subject: string
  eyebrow: string
  headline: string
  body: string
  ctaUrl?: string
  ctaLabel?: string
  footer?: string
}

export function companyEmail(config: Config): string {
  return config.COMPANY_EMAIL || DEFAULT_COMPANY_EMAIL
}

export function emailConfigured(config: Config): boolean {
  return Boolean(config.EMAILJS_SERVICE_ID && config.EMAILJS_TEMPLATE_ID && config.EMAILJS_PUBLIC_KEY)
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

/** Sends one email through the shared template in docs/emailjs-template.html. */
export async function sendEmail(config: Config, message: EmailMessage): Promise<void> {
  if (!emailConfigured(config)) throw new Error('email_not_configured')

  const appUrl = config.PUBLIC_APP_URL.replace(/\/+$/, '')
  const body = JSON.stringify({
    service_id: config.EMAILJS_SERVICE_ID,
    template_id: config.EMAILJS_TEMPLATE_ID,
    user_id: config.EMAILJS_PUBLIC_KEY,
    ...(config.EMAILJS_PRIVATE_KEY ? { accessToken: config.EMAILJS_PRIVATE_KEY } : {}),
    template_params: {
      to_email: message.toEmail,
      reply_to: message.replyTo || companyEmail(config),
      subject: oneLine(message.subject),
      eyebrow: message.eyebrow,
      headline: oneLine(message.headline),
      body: message.body,
      cta_url: message.ctaUrl || appUrl,
      cta_label: message.ctaLabel || 'Visit Hackstreet Boys',
      footer: message.footer || 'Hackstreet Boys Limited',
    },
  })

  const post = () =>
    fetch(EMAILJS_SEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: new URL(appUrl).origin },
      body,
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    })

  let res = await post()
  if (res.status === 429) {
    await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_RETRY_MS))
    res = await post()
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 200)
    throw new Error(`EmailJS ${res.status}: ${detail}`)
  }
}

/** Receipts are best effort: a failed email must not fail a completed payment. */
export async function sendReceiptEmail(
  config: Config,
  payload: {
    toEmail: string
    buyerName: string
    appName: string
    totalKsh: number
    receipt: string
    launchUrl: string | null
    productUrl: string
  },
): Promise<void> {
  if (!emailConfigured(config)) return
  try {
    await sendEmail(config, {
      toEmail: payload.toEmail,
      subject: `Your receipt for ${payload.appName}`,
      eyebrow: 'Payment received',
      headline: `Thank you, ${payload.buyerName}. ${payload.appName} is ready for you.`,
      body: [
        `App: ${payload.appName}`,
        `Amount paid: KES ${payload.totalKsh.toLocaleString('en-US')}`,
        `Receipt: ${payload.receipt}`,
        `Product page: ${payload.productUrl}`,
      ].join('\n'),
      ctaUrl: payload.launchUrl ?? payload.productUrl,
      ctaLabel: `Open ${payload.appName}`,
      footer: `Questions about this payment? Reply to this email or write to ${companyEmail(config)}.`,
    })
  } catch (err) {
    console.error('receipt_email_failed', err instanceof Error ? err.message : err)
  }
}
