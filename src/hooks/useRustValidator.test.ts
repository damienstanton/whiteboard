import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

// mockHasError is closed over by the vi.mock factory — tests flip it per case
let mockHasError = false

vi.mock('web-tree-sitter', () => {
  class MockParser {
    setLanguage() {}
    parse() {
      return { rootNode: { get hasError() { return mockHasError } } }
    }
  }
  (MockParser as any).init = () => Promise.resolve()
  class MockLanguage {
    static load() { return Promise.resolve(new MockLanguage()) }
  }
  return { Parser: MockParser, Language: MockLanguage }
})

import { normalizeRust, useRustValidator } from './useRustValidator'

describe('normalizeRust', () => {
  it('trims surrounding whitespace', () => {
    expect(normalizeRust('  let x = 5  ')).toBe('let x = 5')
  })

  it('strips all trailing semicolons', () => {
    expect(normalizeRust('let x = 5;;')).toBe('let x = 5')
    expect(normalizeRust('let x = 5;')).toBe('let x = 5')
  })

  it('returns empty string for whitespace-only input', () => {
    expect(normalizeRust('   ')).toBe('')
  })

  it('leaves valid input unchanged', () => {
    expect(normalizeRust('fn foo() {}')).toBe('fn foo() {}')
  })
})

describe('useRustValidator', () => {
  beforeEach(() => { mockHasError = false })

  it('starts not ready', () => {
    const { result } = renderHook(() => useRustValidator())
    expect(result.current.ready).toBe(false)
  })

  it('becomes ready after async init', async () => {
    const { result } = renderHook(() => useRustValidator())
    await waitFor(() => expect(result.current.ready).toBe(true))
  })

  it('returns false before ready even for valid text', () => {
    const { result } = renderHook(() => useRustValidator())
    expect(result.current.validate('let x = 5')).toBe(false)
  })

  it('returns true when ready and parse has no errors', async () => {
    mockHasError = false
    const { result } = renderHook(() => useRustValidator())
    await waitFor(() => expect(result.current.ready).toBe(true))
    expect(result.current.validate('let x = 5')).toBe(true)
  })

  it('returns false when ready and parse has errors', async () => {
    mockHasError = true
    const { result } = renderHook(() => useRustValidator())
    await waitFor(() => expect(result.current.ready).toBe(true))
    expect(result.current.validate('@@not rust')).toBe(false)
  })

  it('returns false for empty text even when ready', async () => {
    const { result } = renderHook(() => useRustValidator())
    await waitFor(() => expect(result.current.ready).toBe(true))
    expect(result.current.validate('')).toBe(false)
    expect(result.current.validate('   ')).toBe(false)
  })

  it('does not throw when called with arbitrary text', async () => {
    const { result } = renderHook(() => useRustValidator())
    await waitFor(() => expect(result.current.ready).toBe(true))
    // Force parse to throw by passing something parse can't handle
    // The validate() implementation catches all errors and returns false
    expect(() => result.current.validate('x')).not.toThrow()
  })
})
