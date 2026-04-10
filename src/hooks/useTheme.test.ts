import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useTheme } from './useTheme'

function mockMatchMedia(prefersDark: boolean) {
  const listeners: Array<(e: MediaQueryListEvent) => void> = []
  const mql = {
    matches: prefersDark,
    addEventListener: vi.fn((_: string, cb: (e: MediaQueryListEvent) => void) => {
      listeners.push(cb)
    }),
    removeEventListener: vi.fn(),
    _fire: (matches: boolean) => {
      listeners.forEach(cb => cb({ matches } as MediaQueryListEvent))
    },
  }
  vi.stubGlobal('matchMedia', vi.fn(() => mql))
  return mql
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('init — no stored preference', () => {
  it('detects system dark preference', () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
  })

  it('detects system light preference', () => {
    mockMatchMedia(false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })
})

describe('init — stored preference', () => {
  it('uses stored preference over system', () => {
    mockMatchMedia(true) // system says dark
    localStorage.setItem('theme', 'light') // user said light
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
  })
})

describe('toggleTheme', () => {
  it('switches dark to light', () => {
    mockMatchMedia(true)
    const { result } = renderHook(() => useTheme())
    act(() => { result.current.toggleTheme() })
    expect(result.current.theme).toBe('light')
  })

  it('persists manual override to localStorage', () => {
    mockMatchMedia(false)
    const { result } = renderHook(() => useTheme())
    act(() => { result.current.toggleTheme() })
    expect(localStorage.getItem('theme')).toBe('dark')
  })
})

describe('system change events', () => {
  it('follows system changes when no manual override stored', () => {
    const mql = mockMatchMedia(false)
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
    act(() => { mql._fire(true) })
    expect(result.current.theme).toBe('dark')
  })

  it('ignores system changes when manual override is stored', () => {
    const mql = mockMatchMedia(false)
    localStorage.setItem('theme', 'light')
    const { result } = renderHook(() => useTheme())
    act(() => { mql._fire(true) })
    expect(result.current.theme).toBe('light')
  })
})

describe('side effects', () => {
  it('sets data-theme on documentElement', () => {
    mockMatchMedia(true)
    renderHook(() => useTheme())
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })
})
