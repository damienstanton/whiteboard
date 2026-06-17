export type AuthStatus = 'loading' | 'signed-out' | 'unauthorized' | 'authorized' | 'misconfigured'

export interface AuthUser {
  email: string
  name: string
  picture: string
}

export interface GoogleCredentialPayload {
  email: string
  email_verified: boolean
  name: string
  picture: string
}

export interface GoogleCredentialResponse {
  credential: string
}
