import { useEffect, useRef } from 'react'
import type { AuthStatus } from './types'

interface Props {
  status: AuthStatus
  deniedEmail: string | null
  renderButton: (container: HTMLElement) => void
  signOut: () => void
}

export function SignIn({ status, deniedEmail, renderButton, signOut }: Props) {
  const buttonContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (status === 'signed-out' && buttonContainerRef.current) {
      renderButton(buttonContainerRef.current)
    }
  }, [status, renderButton])

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      gap: '16px',
      padding: '24px',
      textAlign: 'center',
    }}>
      <h1 style={{ fontSize: '20px', fontWeight: 600 }}>Damien's Whiteboard</h1>
      {status === 'unauthorized' && (
        <>
          <p style={{ color: 'var(--text-muted)', maxWidth: '360px' }}>
            <strong>{deniedEmail}</strong> is not on the approved list for this whiteboard.
          </p>
          <button
            onClick={signOut}
            style={{
              padding: '6px 14px',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--surface)',
              color: 'var(--text)',
            }}
          >
            Try another account
          </button>
        </>
      )}
      {status === 'misconfigured' && (
        <p style={{ color: 'var(--danger)', maxWidth: '360px' }}>
          Sign-in isn't configured yet — VITE_GOOGLE_CLIENT_ID is missing.
        </p>
      )}
      {status === 'signed-out' && (
        <>
          <p style={{ color: 'var(--text-muted)' }}>Sign in with an approved Google account to continue.</p>
          <div ref={buttonContainerRef} />
        </>
      )}
    </div>
  )
}
