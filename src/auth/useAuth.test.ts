import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useAuth } from './useAuth'
import * as googleIdentity from './googleIdentity'
import * as allowedEmails from './allowedEmails'

vi.mock('./googleIdentity', () => ({
  loadGoogleIdentityScript: vi.fn(() => Promise.resolve()),
  initializeGoogleIdentity: vi.fn(),
  renderSignInButton: vi.fn(),
  signOutGoogle: vi.fn(),
  decodeCredential: vi.fn(),
}))

vi.mock('./allowedEmails', () => ({
  isApprovedEmail: vi.fn((email: string) => email === 'approved@example.com'),
}))

function fakeUser(email: string) {
  return { email, name: 'Test User', picture: '' }
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  vi.mocked(allowedEmails.isApprovedEmail).mockImplementation(email => email === 'approved@example.com')
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id')
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('initial load', () => {
  it('initializes Google Identity and lands on signed-out with no stored session', async () => {
    const { result } = renderHook(() => useAuth())
    expect(result.current.status).toBe('loading')

    await waitFor(() => expect(result.current.status).toBe('signed-out'))
    expect(googleIdentity.initializeGoogleIdentity).toHaveBeenCalledWith('test-client-id', expect.any(Function))
  })

  it('lands on misconfigured when VITE_GOOGLE_CLIENT_ID is missing', async () => {
    vi.unstubAllEnvs()
    const { result } = renderHook(() => useAuth())

    await waitFor(() => expect(result.current.status).toBe('misconfigured'))
    expect(googleIdentity.loadGoogleIdentityScript).not.toHaveBeenCalled()
  })

  it('restores a previously stored approved user without contacting Google', async () => {
    localStorage.setItem('auth-user', JSON.stringify(fakeUser('approved@example.com')))

    const { result } = renderHook(() => useAuth())

    await waitFor(() => expect(result.current.status).toBe('authorized'))
    expect(result.current.user).toEqual(fakeUser('approved@example.com'))
    expect(googleIdentity.loadGoogleIdentityScript).not.toHaveBeenCalled()
  })

  it('evicts a stored user whose email was removed from the allow-list', async () => {
    localStorage.setItem('auth-user', JSON.stringify(fakeUser('removed@example.com')))

    const { result } = renderHook(() => useAuth())

    await waitFor(() => expect(result.current.status).toBe('signed-out'))
    expect(localStorage.getItem('auth-user')).toBeNull()
  })
})

describe('credential callback', () => {
  it('authorizes an approved email', async () => {
    vi.mocked(googleIdentity.decodeCredential).mockReturnValue({
      ok: true,
      value: { email: 'approved@example.com', email_verified: true, name: 'Test User', picture: '' },
    })

    const { result } = renderHook(() => useAuth())
    await waitFor(() => expect(result.current.status).toBe('signed-out'))

    const onCredential = vi.mocked(googleIdentity.initializeGoogleIdentity).mock.calls[0][1]
    act(() => onCredential({ credential: 'fake-jwt' }))

    expect(result.current.status).toBe('authorized')
    expect(result.current.user?.email).toBe('approved@example.com')
    expect(JSON.parse(localStorage.getItem('auth-user')!).email).toBe('approved@example.com')
  })

  it('denies an email not on the allow-list', async () => {
    vi.mocked(googleIdentity.decodeCredential).mockReturnValue({
      ok: true,
      value: { email: 'stranger@example.com', email_verified: true, name: 'Stranger', picture: '' },
    })

    const { result } = renderHook(() => useAuth())
    await waitFor(() => expect(result.current.status).toBe('signed-out'))

    const onCredential = vi.mocked(googleIdentity.initializeGoogleIdentity).mock.calls[0][1]
    act(() => onCredential({ credential: 'fake-jwt' }))

    expect(result.current.status).toBe('unauthorized')
    expect(result.current.deniedEmail).toBe('stranger@example.com')
  })
})

describe('signOut', () => {
  it('clears session state and calls Google sign-out', async () => {
    localStorage.setItem('auth-user', JSON.stringify(fakeUser('approved@example.com')))
    const { result } = renderHook(() => useAuth())
    await waitFor(() => expect(result.current.status).toBe('authorized'))

    act(() => result.current.signOut())

    expect(googleIdentity.signOutGoogle).toHaveBeenCalled()
    expect(result.current.status).toBe('signed-out')
    expect(result.current.user).toBeNull()
    expect(localStorage.getItem('auth-user')).toBeNull()
  })
})
