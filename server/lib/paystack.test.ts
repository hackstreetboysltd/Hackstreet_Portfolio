import { describe, expect, it } from 'vitest'
import { paystackSignatureOk, parsePaystackCharge, parsePaystackVerify } from './paystack.js'
import { createHmac } from 'node:crypto'

describe('paystackSignatureOk', () => {
  it('accepts a valid HMAC', () => {
    const raw = Buffer.from('{"event":"charge.success"}')
    const sig = createHmac('sha512', 'sk_test_abc').update(raw).digest('hex')
    expect(paystackSignatureOk(raw, sig, 'sk_test_abc')).toBe(true)
    expect(paystackSignatureOk(raw, sig, 'sk_test_other')).toBe(false)
  })
})

describe('parsePaystackCharge', () => {
  it('parses pay_offline', () => {
    expect(
      parsePaystackCharge(
        { status: true, data: { status: 'pay_offline', reference: 'hsabc', id: 9 } },
        'hsabc',
      ),
    ).toEqual({ checkoutRequestId: 'hsabc', merchantRequestId: '9' })
  })
})

describe('parsePaystackVerify', () => {
  it('maps success with matching amount', () => {
    expect(
      parsePaystackVerify(
        {
          status: true,
          data: { status: 'success', amount: 100000, currency: 'KES', reference: 'hs1', receipt_number: 'ABC123' },
        },
        100000,
      ).resultCode,
    ).toBe('0')
  })
})