/** Normalize Kenyan mobile to 2547XXXXXXXX for Paystack. */
export function normalizeKenyanPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 9 && digits.startsWith('7')) return `254${digits}`
  if (digits.length === 10 && digits.startsWith('07')) return `254${digits.slice(1)}`
  if (digits.length === 12 && digits.startsWith('254')) return digits
  if (digits.length === 13 && digits.startsWith('2540')) return `254${digits.slice(4)}`
  return null
}

export function kenyanPhoneLabel(msisdn: string): string {
  if (msisdn.length === 12 && msisdn.startsWith('254')) {
    return `0${msisdn.slice(3)}`
  }
  return msisdn
}