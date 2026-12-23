import emailjs from '@emailjs/browser'

const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID
const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY
const buyTemplate = import.meta.env.VITE_EMAILJS_TEMPLATE_BUY
const collabTemplate = import.meta.env.VITE_EMAILJS_TEMPLATE_COLLAB

export const companyEmail =
  import.meta.env.VITE_COMPANY_EMAIL || 'hello@hackstreetboys.com'

function missingConfig(kind) {
  if (!serviceId || !publicKey) return true
  if (kind === 'buy' && !buyTemplate) return true
  if (kind === 'collab' && !collabTemplate) return true
  return false
}

export async function sendBuyRequest(payload) {
  if (missingConfig('buy')) {
    throw new Error(
      'Buy requests are not connected yet. Add the EmailJS keys, then try again.',
    )
  }

  await emailjs.send(
    serviceId,
    buyTemplate,
    {
      to_email: companyEmail,
      request_type: 'Buy',
      suite_name: payload.suiteName,
      from_name: payload.name,
      from_email: payload.email,
      organisation: payload.organisation,
      message: payload.note,
    },
    { publicKey },
  )
}

export async function sendCollabRequest(payload) {
  if (missingConfig('collab')) {
    throw new Error(
      'Collaboration requests are not connected yet. Add the EmailJS keys, then try again.',
    )
  }

  await emailjs.send(
    serviceId,
    collabTemplate,
    {
      to_email: companyEmail,
      request_type: 'Collaborate',
      intent: payload.intent,
      suite_or_service: payload.target,
      from_name: payload.name,
      from_email: payload.email,
      message: payload.message,
    },
    { publicKey },
  )
}
