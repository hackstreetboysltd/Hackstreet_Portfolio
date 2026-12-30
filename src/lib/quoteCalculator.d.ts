// Types for the API, which imports the shared calculator.
export const DEFAULT_COMPANY_EMAIL: string
export const QUOTE_REFERENCE_PATTERN: RegExp

export type QuoteInput = {
  serviceId: string
  clientType: 'individual' | 'organization'
  answers: Record<string, string>
  selectedAddonIds: string[]
  addonOptions?: Record<string, string[]>
  reference?: string
  contactEmail?: string
}

export type Quote = {
  reference: string
  serviceId: string
  serviceTitle: string
  clientType: 'individual' | 'organization'
  answers: Record<string, string>
  selectedAddonIds: string[]
  addonOptions: Record<string, string[]>
  totalMin: number
  totalMax: number
  contactEmail: string
}

export function buildQuote(input: QuoteInput): Quote
export function formatQuoteTotal(quote: Quote): string
export function formatQuoteEmailBody(quote: Quote): string
