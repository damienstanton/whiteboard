import { describe, it, expect } from 'vitest'
import { isApprovedEmail } from './allowedEmails'

describe('isApprovedEmail', () => {
  it('approves a seeded email', () => {
    expect(isApprovedEmail('damien.stanton@colorado.edu')).toBe(true)
  })

  it('is case-insensitive', () => {
    expect(isApprovedEmail('Damien.Stanton@Colorado.EDU')).toBe(true)
  })

  it('rejects an email not on the list', () => {
    expect(isApprovedEmail('stranger@example.com')).toBe(false)
  })
})
