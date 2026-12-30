import { createHash } from 'node:crypto'
import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import type pg from 'pg'
import type { Config } from '../lib/config.js'
import { requireUser } from '../lib/session.js'
import { companyEmail, emailConfigured, sendEmail, type EmailMessage } from '../lib/email.js'
import { saveQuote } from '../lib/quotes.js'
import { releaseEmailSend, reserveEmailSend, type EmailKind } from '../lib/emailLimit.js'
import {
  QUOTE_REFERENCE_PATTERN,
  buildQuote,
  formatQuoteEmailBody,
  formatQuoteTotal,
  type Quote,
} from '../../src/lib/quoteCalculator.js'

const shortText = (max: number) => z.string().trim().min(1).max(max)

const QuoteBody = z.object({
  reference: z.string().regex(QUOTE_REFERENCE_PATTERN),
  serviceId: shortText(60),
  clientType: z.enum(['individual', 'organization']),
  answers: z.record(z.string().max(40), z.string().max(120)),
  selectedAddonIds: z.array(shortText(40)).max(10),
  addonOptions: z.record(z.string().max(40), z.array(shortText(40)).max(10)).default({}),
})

const CollabBody = z.object({
  intent: shortText(80),
  target: shortText(120),
  name: shortText(120),
  email: z.string().trim().email().max(254),
  message: shortText(4000),
})

const QuestionBody = z.object({
  appSlug: shortText(80),
  appName: shortText(120),
  question: z.string().trim().min(5).max(2000),
})

function clientKey(req: Request): string {
  // Vercel overwrites x-forwarded-for, so it is only trusted there.
  const forwarded = process.env.VERCEL ? req.get('x-forwarded-for')?.split(',')[0]?.trim() : ''
  const ip = forwarded || req.ip || 'unknown'
  return createHash('sha256').update(ip).digest('hex').slice(0, 32)
}

function logFailure(label: string, err: unknown) {
  console.error(label, err instanceof Error ? err.message : err)
}

export function emailRouter(pool: pg.Pool, config: Config, copyDelayMs = 1_100): Router {
  const r = Router()
  const inbox = companyEmail(config)
  const appUrl = config.PUBLIC_APP_URL.replace(/\/+$/, '')

  /** Reserves quota and sends. Responds and returns false when the email was not sent. */
  async function deliver(
    res: Response,
    kind: EmailKind,
    sender: string,
    message: EmailMessage,
  ): Promise<boolean> {
    if (!emailConfigured(config)) {
      res.status(503).json({ detail: `Email is unavailable right now. Write to us at ${inbox}.` })
      return false
    }
    const reservation = await reserveEmailSend(pool, kind, sender)
    if (!reservation) {
      res.status(429).json({
        detail: `Too many emails were sent recently. Try again later or write to ${inbox}.`,
      })
      return false
    }
    try {
      await sendEmail(config, message)
      return true
    } catch (err) {
      logFailure(`${kind}_email_failed`, err)
      await releaseEmailSend(pool, reservation).catch((e) => logFailure('email_release_failed', e))
      res.status(502).json({ detail: 'We could not send the email. Please try again.' })
      return false
    }
  }

  r.post('/quote', requireUser, async (req, res) => {
    const parsed = QuoteBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(422).json({ detail: 'Invalid quote details.' })
      return
    }
    let quote: Quote
    try {
      quote = buildQuote({ ...parsed.data, contactEmail: inbox })
    } catch {
      res.status(422).json({ detail: 'Unknown service.' })
      return
    }

    const user = req.user!
    // The quote is issued to the user in the wizard even when email delivery fails.
    await saveQuote(pool, user.id, quote).catch((err) => logFailure('quote_save_failed', err))

    const name = user.display_name || user.email
    const body = formatQuoteEmailBody(quote)
    const sent = await deliver(res, 'quote', user.id, {
      toEmail: user.email,
      replyTo: inbox,
      subject: `Your ${quote.serviceTitle} quotation (${quote.reference})`,
      eyebrow: 'Preliminary estimate',
      headline: `Hi ${name}, here is your estimate: ${formatQuoteTotal(quote)}`,
      body,
      ctaUrl: `${appUrl}/products`,
      ctaLabel: 'Browse our products',
      footer:
        'This is an indicative quotation, not a binding contract. Reply to this email to book a short discovery call.',
    })
    if (!sent) return

    try {
      // EmailJS accepts one request per second.
      await new Promise((resolve) => setTimeout(resolve, copyDelayMs))
      await sendEmail(config, {
        toEmail: inbox,
        replyTo: user.email,
        subject: `New quote: ${quote.serviceTitle} for ${name} (${quote.reference})`,
        eyebrow: 'New quote request',
        headline: `${name} requested a quote for ${quote.serviceTitle}`,
        body: `Name: ${name}\nEmail: ${user.email}\n\n${body}`,
        ctaUrl: `${appUrl}/products`,
        ctaLabel: 'Open products',
        footer: 'Reply to this email to reach the client.',
      })
    } catch (err) {
      // The client already has their copy, so a retry would only duplicate it.
      logFailure('quote_copy_email_failed', err)
    }
    res.json({ ok: true, sentTo: user.email })
  })

  r.post('/collab', async (req, res) => {
    const parsed = CollabBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(422).json({ detail: 'Check that every field is filled in and your email is valid.' })
      return
    }
    const { intent, target, name, email, message } = parsed.data
    const sent = await deliver(res, 'collab', clientKey(req), {
      toEmail: inbox,
      replyTo: email,
      subject: `Collaboration request: ${target}`,
      eyebrow: 'Collaboration request',
      headline: `${name} wants to collaborate on ${target}`,
      body: `Name: ${name}\nEmail: ${email}\nInterest: ${intent}\nSoftware or service: ${target}\n\n${message}`,
      ctaUrl: `${appUrl}/collaborate`,
      ctaLabel: 'Open collaborate page',
      footer: 'Reply to this email to reach the sender.',
    })
    if (sent) res.json({ ok: true })
  })

  r.post('/question', requireUser, async (req, res) => {
    const parsed = QuestionBody.safeParse(req.body)
    if (!parsed.success) {
      res.status(422).json({ detail: 'Please enter a question between 5 and 2,000 characters.' })
      return
    }
    const { appSlug, appName, question } = parsed.data
    const user = req.user!
    const name = user.display_name || user.email
    const sent = await deliver(res, 'question', user.id, {
      toEmail: inbox,
      replyTo: user.email,
      subject: `Question about ${appName}`,
      eyebrow: 'Product question',
      headline: `${name} asked about ${appName}`,
      body: `Name: ${name}\nEmail: ${user.email}\nProduct: ${appName}\n\n${question}`,
      ctaUrl: `${appUrl}/products/${encodeURIComponent(appSlug)}`,
      ctaLabel: 'Open product page',
      footer: 'Reply to this email to answer the question.',
    })
    if (sent) res.json({ ok: true })
  })

  return r
}
