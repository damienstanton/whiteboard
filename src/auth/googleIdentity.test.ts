import { describe, it, expect, beforeEach, vi } from 'vitest'
import { decodeCredential } from './googleIdentity'

function fakeJwt(payload: Record<string, unknown>): string {
  const base64url = (obj: unknown) => {
    const bytes = new TextEncoder().encode(JSON.stringify(obj))
    const binary = Array.from(bytes, byte => String.fromCharCode(byte)).join('')
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  return `${base64url({ alg: 'RS256' })}.${base64url(payload)}.signature`
}

describe('decodeCredential', () => {
  it('decodes a well-formed credential', () => {
    const jwt = fakeJwt({ email: 'a@b.com', email_verified: true, name: 'A B', picture: 'https://x' })
    const result = decodeCredential(jwt)
    expect(result).toEqual({
      ok: true,
      value: { email: 'a@b.com', email_verified: true, name: 'A B', picture: 'https://x' },
    })
  })

  it('defaults missing optional fields', () => {
    const jwt = fakeJwt({ email: 'a@b.com', name: 'A B' })
    const result = decodeCredential(jwt)
    expect(result).toEqual({
      ok: true,
      value: { email: 'a@b.com', email_verified: false, name: 'A B', picture: '' },
    })
  })

  it('rejects a JWT without three segments', () => {
    expect(decodeCredential('not-a-jwt')).toEqual({
      ok: false,
      error: 'malformed JWT: expected 3 segments',
    })
  })

  it('rejects a payload missing required fields', () => {
    const jwt = fakeJwt({ name: 'A B' })
    expect(decodeCredential(jwt).ok).toBe(false)
  })

  it('rejects an unparseable payload segment', () => {
    expect(decodeCredential('header.not-base64!.sig').ok).toBe(false)
  })

  it('decodes non-ASCII characters in the name correctly', () => {
    const jwt = fakeJwt({ email: 'a@b.com', name: '渡辺 太郎' })
    const result = decodeCredential(jwt)
    expect(result).toEqual({
      ok: true,
      value: { email: 'a@b.com', email_verified: false, name: '渡辺 太郎', picture: '' },
    })
  })
})

describe('loadGoogleIdentityScript', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    delete (window as { google?: unknown }).google
    vi.resetModules()
  })

  it('resolves immediately when already loaded', async () => {
    ;(window as unknown as { google: unknown }).google = { accounts: { id: {} } }
    const { loadGoogleIdentityScript } = await import('./googleIdentity')
    await expect(loadGoogleIdentityScript()).resolves.toBeUndefined()
    expect(document.head.querySelector('script')).toBeNull()
  })

  it('injects exactly one script tag for concurrent calls', async () => {
    const { loadGoogleIdentityScript } = await import('./googleIdentity')
    const first = loadGoogleIdentityScript()
    const second = loadGoogleIdentityScript()
    expect(first).toBe(second)
    expect(document.head.querySelectorAll('script').length).toBe(1)
  })

  it('rejects when the script fails to load', async () => {
    const { loadGoogleIdentityScript } = await import('./googleIdentity')
    const pending = loadGoogleIdentityScript()
    const script = document.head.querySelector('script')!
    script.dispatchEvent(new Event('error'))
    await expect(pending).rejects.toThrow('failed to load Google Identity Services script')
  })

  it('allows a retry after a failed load', async () => {
    const { loadGoogleIdentityScript } = await import('./googleIdentity')
    const firstAttempt = loadGoogleIdentityScript()
    document.head.querySelector('script')!.dispatchEvent(new Event('error'))
    await expect(firstAttempt).rejects.toThrow()
    expect(document.head.querySelector('script')).toBeNull()

    const secondAttempt = loadGoogleIdentityScript()
    expect(document.head.querySelectorAll('script').length).toBe(1)
    document.head.querySelector('script')!.dispatchEvent(new Event('load'))
    await expect(secondAttempt).resolves.toBeUndefined()
  })
})
