import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useBoards } from './useBoards'

const STORAGE_KEY = 'boards'

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('createBoard', () => {
  it('returns a board with the given name, a uuid id, empty elements, and updatedAt', () => {
    const { result } = renderHook(() => useBoards())
    let board: ReturnType<typeof result.current.createBoard>
    act(() => { board = result.current.createBoard('Alpha') })
    expect(board!.name).toBe('Alpha')
    expect(board!.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(board!.elements).toEqual([])
    expect(board!.updatedAt).toBeGreaterThan(0)
  })

  it('persists the new board to localStorage', () => {
    const { result } = renderHook(() => useBoards())
    act(() => { result.current.createBoard('Beta') })
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    expect(stored).toHaveLength(1)
    expect(stored[0].name).toBe('Beta')
  })
})

describe('deleteBoard', () => {
  it('removes the board with the given id', () => {
    const { result } = renderHook(() => useBoards())
    let id: string
    act(() => { id = result.current.createBoard('ToDelete').id })
    act(() => { result.current.deleteBoard(id!) })
    expect(result.current.boards).toHaveLength(0)
  })
})

describe('renameBoard', () => {
  it('updates the name and bumps updatedAt', async () => {
    const { result } = renderHook(() => useBoards())
    let id: string
    let originalUpdatedAt: number
    act(() => {
      const b = result.current.createBoard('Old')
      id = b.id
      originalUpdatedAt = b.updatedAt
    })
    await new Promise(r => setTimeout(r, 5))
    act(() => { result.current.renameBoard(id!, 'New') })
    const board = result.current.boards.find(b => b.id === id!)!
    expect(board.name).toBe('New')
    expect(board.updatedAt).toBeGreaterThan(originalUpdatedAt!)
  })
})

describe('saveBoard', () => {
  it('updates elements and appState for the given id', () => {
    const { result } = renderHook(() => useBoards())
    let id: string
    act(() => { id = result.current.createBoard('Canvas').id })
    const fakeElements = [{ id: 'el1', type: 'rectangle' }] as any
    const fakeAppState = { zoom: { value: 1.5 as any } }
    act(() => { result.current.saveBoard(id!, fakeElements, fakeAppState) })
    const board = result.current.boards.find(b => b.id === id!)!
    expect(board.elements).toEqual(fakeElements)
    expect(board.appState).toEqual(fakeAppState)
  })
})

describe('exportBoard', () => {
  it('triggers a download with valid .excalidraw JSON content', () => {
    const { result } = renderHook(() => useBoards())
    let id: string
    act(() => { id = result.current.createBoard('Export Me').id })

    const createObjectURL = vi.fn(() => 'blob:mock')
    const revokeObjectURL = vi.fn()
    const click = vi.fn()
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })

    const anchor = { href: '', download: '', click } as any
    vi.spyOn(document, 'createElement').mockReturnValue(anchor)
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => anchor)
    vi.spyOn(document.body, 'removeChild').mockImplementation(() => anchor)

    let captured: Blob | undefined
    ;(createObjectURL as any).mockImplementation((b: Blob) => { captured = b; return 'blob:mock' })

    act(() => { result.current.exportBoard(id!) })

    expect(click).toHaveBeenCalled()
    expect(anchor.download).toMatch(/\.excalidraw$/)
    return captured!.text().then(text => {
      const json = JSON.parse(text)
      expect(json.type).toBe('excalidraw')
      expect(Array.isArray(json.elements)).toBe(true)
    })
  })
})

describe('importBoard', () => {
  it('adds a new board with a fresh id from a .excalidraw file', async () => {
    const { result } = renderHook(() => useBoards())
    const content = JSON.stringify({
      type: 'excalidraw',
      elements: [{ id: 'imported-el', type: 'ellipse' }],
      appState: { theme: 'light' },
    })
    const file = new File([content], 'board.excalidraw', { type: 'application/json' })
    await act(async () => { await result.current.importBoard(file) })
    expect(result.current.boards).toHaveLength(1)
    expect(result.current.boards[0].name).toBe('board')
    expect(result.current.boards[0].elements).toEqual([{ id: 'imported-el', type: 'ellipse' }])
  })
})

describe('localStorage round-trip', () => {
  it('rehydrates boards from localStorage on mount', () => {
    const existing = [{
      id: 'abc-123',
      name: 'Persisted',
      updatedAt: 1000,
      elements: [],
      appState: {},
    }]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing))
    const { result } = renderHook(() => useBoards())
    expect(result.current.boards).toHaveLength(1)
    expect(result.current.boards[0].name).toBe('Persisted')
  })
})
