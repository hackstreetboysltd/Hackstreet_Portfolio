import { ApiError, api } from './api'
import { DEFAULT_COMPANY_EMAIL, quoteInput } from './quoteCalculator'

export const companyEmail = import.meta.env.VITE_COMPANY_EMAIL || DEFAULT_COMPANY_EMAIL

async function post(kind, payload) {
  try {
    return await api(`/api/email/${kind}`, { method: 'POST', body: JSON.stringify(payload) })
  } catch (err) {
    // Errors without an API message (network failure, proxy error) get a readable one.
    if (err instanceof ApiError && [401, 422, 429, 502, 503].includes(err.status) && err.message) {
      throw err
    }
    throw new Error('We could not send the email. Please try again.')
  }
}

export function sendQuoteEmail(quote) {
  return post('quote', { ...quoteInput(quote), reference: quote.reference })
}

export function sendCollabRequest(payload) {
  return post('collab', payload)
}

export function sendProductQuestion(payload) {
  return post('question', payload)
}
