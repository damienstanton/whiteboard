import { useCallback, useEffect, useState } from 'react'
import type { AuthStatus, AuthUser } from './types'
import { isApprovedEmail } from './allowedEmails'
import {
  decodeCredential,
  initializeGoogleIdentity,
  loadGoogleIdentityScript,
  renderSignInButton,
  signOutGoogle,
} from './googleIdentity'

const STORAGE_KEY = 'auth-user'

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

function persistUser(user: AuthUser | null): void {
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  else localStorage.removeItem(STORAGE_KEY)
}

export function useAuth() {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [deniedEmail, setDeniedEmail] = useState<string | null>(null)

  const applyCredential = useCallback((credentialJwt: string) => {
    const result = decodeCredential(credentialJwt)
    if (!result.ok) return

    const { email, name, picture } = result.value
    if (!isApprovedEmail(email)) {
      setDeniedEmail(email)
      setStatus('unauthorized')
      return
    }

    const authUser: AuthUser = { email, name, picture }
    persistUser(authUser)
    setUser(authUser)
    setDeniedEmail(null)
    setStatus('authorized')
  }, [])

  useEffect(() => {
    const stored = loadStoredUser()
    if (stored && isApprovedEmail(stored.email)) {
      setUser(stored)
      setStatus('authorized')
      return
    }
    if (stored) persistUser(null) // previously approved email was removed from the allow-list

    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
    if (!clientId) {
      console.warn('VITE_GOOGLE_CLIENT_ID is not set; Google sign-in is disabled.')
      setStatus('misconfigured')
      return
    }

    let cancelled = false
    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return
        initializeGoogleIdentity(clientId, response => applyCredential(response.credential))
        setStatus('signed-out')
      })
      .catch(() => {
        if (!cancelled) setStatus('signed-out')
      })

    return () => { cancelled = true }
  }, [applyCredential])

  const signOut = useCallback(() => {
    signOutGoogle()
    persistUser(null)
    setUser(null)
    setDeniedEmail(null)
    setStatus('signed-out')
  }, [])

  return { status, user, deniedEmail, renderButton: renderSignInButton, signOut }
}
