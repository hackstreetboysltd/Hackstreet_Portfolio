import type { Config } from './config.js'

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
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_RECEIPT, EMAILJS_PRIVATE_KEY, COMPANY_EMAIL } =
    config
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_RECEIPT || !EMAILJS_PRIVATE_KEY) {
    return
  }
  const body = {
    service_id: EMAILJS_SERVICE_ID,
    template_id: EMAILJS_TEMPLATE_RECEIPT,
    user_id: EMAILJS_PRIVATE_KEY,
    template_params: {
      to_email: payload.toEmail,
      from_name: 'Hackstreet Boys',
      buyer_name: payload.buyerName,
      app_name: payload.appName,
      total_ksh: String(payload.totalKsh),
      receipt: payload.receipt,
      launch_url: payload.launchUrl ?? payload.productUrl,
      product_url: payload.productUrl,
      company_email: COMPANY_EMAIL ?? '',
    },
  }
  try {
    await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    /* non-fatal */
  }
}