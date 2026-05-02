import { useState } from 'react'
import type { Board } from '../types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'

const STORAGE_KEY = 'boards'

function load(): Board[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Board[]) : []
  } catch {
    return []
  }
}

function persist(boards: Board[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(boards))
}

export function useBoards() {
  const [boards, setBoards] = useState<Board[]>(load)

  function update(fn: (prev: Board[]) => Board[]): void {
    setBoards(prev => {
      const next = fn(prev)
      persist(next)
      return next
    })
  }

  function createBoard(name: string): Board {
    const board: Board = {
      id: crypto.randomUUID(),
      name,
      updatedAt: Date.now(),
      elements: [],
      appState: {},
    }
    update(prev => [board, ...prev])
    return board
  }

  function deleteBoard(id: string): void {
    update(prev => prev.filter(b => b.id !== id))
  }

  function renameBoard(id: string, name: string): void {
    update(prev => prev.map(b => b.id === id ? { ...b, name, updatedAt: Date.now() } : b))
  }

  function saveBoard(
    id: string,
    elements: readonly ExcalidrawElement[],
    appState: Partial<AppState>,
  ): void {
    // collaborators is a Map — JSON.stringify turns it into {} which crashes
    // Excalidraw on next load when it tries to call Map methods on a plain object
    const { collaborators, ...safeState } = appState as AppState
    update(prev => prev.map(b =>
      b.id === id ? { ...b, elements, appState: safeState, updatedAt: Date.now() } : b,
    ))
  }

  function exportBoard(id: string): void {
    const board = boards.find(b => b.id === id)
    if (!board) return
    const data = JSON.stringify({
      type: 'excalidraw',
      version: 2,
      elements: board.elements,
      appState: board.appState,
    }, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${board.name}.excalidraw`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  async function importBoard(file: File): Promise<void> {
    const text = await file.text()
    const json = JSON.parse(text)
    if (typeof json !== 'object' || json === null || json.type !== 'excalidraw') {
      throw new Error('Not a valid .excalidraw file')
    }
    const name = file.name.replace(/\.excalidraw$/, '')
    const board: Board = {
      id: crypto.randomUUID(),
      name,
      updatedAt: Date.now(),
      elements: json.elements ?? [],
      appState: json.appState ?? {},
    }
    update(prev => [board, ...prev])
  }

  return { boards, createBoard, deleteBoard, renameBoard, saveBoard, exportBoard, importBoard }
}
