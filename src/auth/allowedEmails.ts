// Approved sign-in emails. Add or remove an address and redeploy to change access.
const APPROVED_EMAILS = new Set<string>([
  'damien.stanton@colorado.edu',
])

export function isApprovedEmail(email: string): boolean {
  return APPROVED_EMAILS.has(email.toLowerCase())
}
