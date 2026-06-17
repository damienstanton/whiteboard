import type { GoogleCredentialPayload, GoogleCredentialResponse } from './types'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(config: {
            client_id: string
            callback: (response: GoogleCredentialResponse) => void
          }): void
          renderButton(container: HTMLElement, options: {
            type: 'standard'
            theme: 'outline' | 'filled_blue' | 'filled_black'
            size: 'large' | 'medium' | 'small'
          }): void
          disableAutoSelect(): void
        }
      }
    }
  }
}

export type DecodeResult =
  | { ok: true; value: GoogleCredentialPayload }
  | { ok: false; error: string }

const GIS_SRC = 'https://accounts.google.com/gsi/client'
let scriptPromise: Promise<void> | null = null

export function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const onLoad = () => resolve()
    const onError = () => reject(new Error('failed to load Google Identity Services script'))

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', onLoad)
      existing.addEventListener('error', onError)
      return
    }

    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.addEventListener('load', onLoad)
    script.addEventListener('error', onError)
    document.head.appendChild(script)
  })

  return scriptPromise
}

export function initializeGoogleIdentity(
  clientId: string,
  onCredential: (response: GoogleCredentialResponse) => void,
): void {
  window.google!.accounts.id.initialize({
    client_id: clientId,
    callback: onCredential,
  })
}

export function renderSignInButton(container: HTMLElement): void {
  window.google?.accounts.id.renderButton(container, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
  })
}

export function signOutGoogle(): void {
  window.google?.accounts.id.disableAutoSelect()
}

function base64UrlDecode(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const pad = (4 - base64.length % 4) % 4
  return atob(base64.padEnd(base64.length + pad, '='))
}

export function decodeCredential(jwt: string): DecodeResult {
  const parts = jwt.split('.')
  if (parts.length !== 3) {
    return { ok: false, error: 'malformed JWT: expected 3 segments' }
  }

  try {
    const payload = JSON.parse(base64UrlDecode(parts[1])) as Partial<GoogleCredentialPayload>
    if (typeof payload.email !== 'string' || typeof payload.name !== 'string') {
      return { ok: false, error: 'credential payload missing required fields' }
    }
    return {
      ok: true,
      value: {
        email: payload.email,
        email_verified: payload.email_verified ?? false,
        name: payload.name,
        picture: payload.picture ?? '',
      },
    }
  } catch {
    return { ok: false, error: 'failed to parse credential payload' }
  }
}
