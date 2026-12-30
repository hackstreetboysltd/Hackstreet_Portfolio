import { createSign, generateKeyPairSync, type KeyObject } from 'node:crypto'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { verifyGoogleIdToken } from './google.js'

const audience = 'test-client-id'
const kid = 'unit-test-kid'

let privateKey: KeyObject
let publicJwk: Record<string, unknown>

function b64urlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function signToken(payload: Record<string, unknown>): string {
  const header = b64urlJson({ alg: 'RS256', kid })
  const body = b64urlJson(payload)
  const data = `${header}.${body}`
  const signer = createSign('RSA-SHA256')
  signer.update(data)
  signer.end()
  const sig = signer.sign(privateKey, 'base64url')
  return `${data}.${sig}`
}

beforeAll(() => {
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 })
  privateKey = pair.privateKey
  publicJwk = {
    ...(pair.publicKey.export({ format: 'jwk' }) as Record<string, unknown>),
    kid,
    use: 'sig',
    alg: 'RS256',
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubJwks() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ keys: [publicJwk] }),
    })),
  )
}

function basePayload(expSec: number) {
  return {
    iss: 'https://accounts.google.com',
    aud: audience,
    exp: expSec,
    sub: 'google-sub-123',
    email: 'user@example.com',
    email_verified: true,
    name: 'User',
  }
}

describe('verifyGoogleIdToken', () => {
  it('accepts expired exp when trustFreshExchange is set', async () => {
    stubJwks()
    const exp = Math.floor(Date.now() / 1000) - 7200
    const token = signToken(basePayload(exp))

    const claims = await verifyGoogleIdToken(token, audience, {
      trustFreshExchange: true,
      nowMs: Date.now(),
    })

    expect(claims.email).toBe('user@example.com')
    expect(claims.sub).toBe('google-sub-123')
  })

  it('rejects expired exp without trustFreshExchange', async () => {
    stubJwks()
    const exp = Math.floor(Date.now() / 1000) - 7200
    const token = signToken(basePayload(exp))

    await expect(
      verifyGoogleIdToken(token, audience, { nowMs: Date.now() }),
    ).rejects.toThrow('exp')
  })
})