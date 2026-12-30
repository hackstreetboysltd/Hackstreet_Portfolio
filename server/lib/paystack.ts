import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const CHARGE_URL = 'https://api.paystack.co/charge'

export type PaystackCreds = {
  secretKey: string
}

export function paystackSignatureOk(
  rawBody: Buffer,
  signature: string | undefined,
  secretKey: string,
): boolean {
  if (!signature || signature.length < 32 || signature.length > 256) return false
  const digest = createHmac('sha512', secretKey).update(rawBody).digest('hex')
  const left = Buffer.from(digest, 'utf8')
  const right = Buffer.from(signature, 'utf8')
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function paystackReference(): string {
  return `hs${randomBytes(16).toString('hex')}`
}

export const PAYSTACK_TEST_MPESA = '254710000000'

export function paystackPhone(msisdn: string): string {
  const digits = msisdn.replace(/\D/g, '')
  return digits.startsWith('254') ? `+${digits}` : `+254${digits}`
}

export function paystackChargePhone(phone: string, secretKey: string): string {
  if (secretKey.startsWith('sk_test_')) return paystackPhone(PAYSTACK_TEST_MPESA)
  return paystackPhone(phone)
}

const PROMPT_STATUSES = new Set([
  'pay_offline',
  'pending',
  'ongoing',
  'processing',
  'queued',
  'open_url',
])

function asRecord(json: unknown): Record<string, unknown> | undefined {
  if (typeof json !== 'object' || json === null) return undefined
  return json as Record<string, unknown>
}

export type StkPushResult = {
  checkoutRequestId: string
  merchantRequestId: string
}

export type StkQueryParsed = {
  resultCode: string
  resultDesc: string
  paidAmountSubunits?: number
}

function chargeReference(data: Record<string, unknown> | undefined, sentReference: string): string {
  const echoed = typeof data?.reference === 'string' ? data.reference : ''
  return (echoed || sentReference).slice(0, 64)
}

function chargeResult(data: Record<string, unknown> | undefined, reference: string): StkPushResult {
  const id = data?.id
  const merchant =
    typeof id === 'number' || typeof id === 'string' ? String(id).slice(0, 64) : reference
  return { checkoutRequestId: reference, merchantRequestId: merchant }
}

export function parsePaystackCharge(json: unknown, sentReference: string): StkPushResult {
  const root = asRecord(json)
  const data = asRecord(root?.data)
  const reference = chargeReference(data, sentReference)
  const status = typeof data?.status === 'string' ? data.status : ''
  if (reference && (PROMPT_STATUSES.has(status) || status === 'success')) {
    return chargeResult(data, reference)
  }
  if (root?.status === true && reference && status !== 'failed' && status !== 'abandoned') {
    return chargeResult(data, reference)
  }
  throw new Error('paystack_charge_failed')
}

export function parsePaystackVerify(json: unknown, expectedSubunits: number): StkQueryParsed {
  const root = asRecord(json)
  const data = asRecord(root?.data)
  if (root?.status !== true || !data) throw new Error('paystack_verify_failed')
  const status = typeof data.status === 'string' ? data.status : ''
  const reference = typeof data.reference === 'string' ? data.reference : ''
  if (status === 'success') {
    const amount = data.amount
    const currency = data.currency
    const subunits = typeof amount === 'number' ? amount : Number(amount)
    if (currency !== 'KES' || !Number.isInteger(subunits) || subunits !== expectedSubunits) {
      return { resultCode: '4999', resultDesc: 'amount_mismatch', paidAmountSubunits: subunits }
    }
    const receipt = data.receipt_number
    const receiptStr =
      typeof receipt === 'string' && /^[A-Za-z0-9]{6,20}$/.test(receipt)
        ? receipt
        : reference.slice(0, 64)
    return { resultCode: '0', resultDesc: receiptStr, paidAmountSubunits: subunits }
  }
  if (PROMPT_STATUSES.has(status)) {
    return { resultCode: '4999', resultDesc: status }
  }
  return { resultCode: '1', resultDesc: status || 'failed' }
}

export type StkPushInput = {
  phone: string
  amountKsh: number
  accountRef: string
  email: string
}

export function paystackStkClient(
  creds: PaystackCreds,
  expectedSubunitsFor: (reference: string) => Promise<number>,
) {
  async function authed(url: string, init: RequestInit): Promise<unknown> {
    const res = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${creds.secretKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(20_000),
    })
    try {
      return await res.json()
    } catch {
      return null
    }
  }

  return {
    async push(input: StkPushInput): Promise<StkPushResult> {
      const email = input.email.trim().toLowerCase()
      if (!email.includes('@')) throw new Error('paystack_email_required')
      const reference = paystackReference()
      const json = await authed(CHARGE_URL, {
        method: 'POST',
        body: JSON.stringify({
          amount: input.amountKsh * 100,
          email,
          currency: 'KES',
          reference,
          metadata: { account_ref: input.accountRef.slice(0, 12) },
          mobile_money: {
            phone: paystackChargePhone(input.phone, creds.secretKey),
            provider: 'mpesa',
          },
        }),
      })
      return parsePaystackCharge(json, reference)
    },
    async query(checkoutRequestId: string): Promise<StkQueryParsed> {
      const expected = await expectedSubunitsFor(checkoutRequestId)
      const json = await authed(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(checkoutRequestId)}`,
        { method: 'GET' },
      )
      return parsePaystackVerify(json, expected)
    },
  }
}