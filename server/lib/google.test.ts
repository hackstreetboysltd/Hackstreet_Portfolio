import { createSign, generateKeyPairSync, type KeyObject } from 'node:crypto'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { normalizeGooglePicture, verifyGoogleIdToken } from './google.js'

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
    expect(claims.pictureUrl).toBeNull()
  })

  it('keeps a Google-hosted profile picture from the ID token', async () => {
    stubJwks()
    const picture = 'https://lh3.googleusercontent.com/a/photo=s96-c'
    const token = signToken({
      ...basePayload(Math.floor(Date.now() / 1000) + 600),
      picture,
    })

    const claims = await verifyGoogleIdToken(token, audience)
    expect(claims.pictureUrl).toBe(picture)
  })

  it('drops profile pictures that are not Google-hosted HTTPS URLs', () => {
    expect(normalizeGooglePicture('http://lh3.googleusercontent.com/a/photo')).toBeNull()
    expect(normalizeGooglePicture('https://evil.example/photo.png')).toBeNull()
    expect(normalizeGooglePicture('https://lh3.googleusercontent.com.evil.example/a')).toBeNull()
    expect(normalizeGooglePicture(12)).toBeNull()
    expect(normalizeGooglePicture(`https://lh3.googleusercontent.com/${'a'.repeat(2100)}`)).toBeNull()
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