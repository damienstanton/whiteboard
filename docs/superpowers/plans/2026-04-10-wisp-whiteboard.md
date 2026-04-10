# Wisp Whiteboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold a static Vite + React 18 + TypeScript site with Excalidraw, multi-board management via localStorage, and system-aware light/dark mode.

**Architecture:** `App.tsx` owns `activeBoardId` state and switches between `<Dashboard>` and `<Canvas>` views. A `useBoards` hook encapsulates all localStorage CRUD, export, and import logic. A `useTheme` hook tracks theme, following system preference unless the user has manually toggled.

**Tech Stack:** Vite, React 18, TypeScript (strict), pnpm, @excalidraw/excalidraw, Vitest

---

## File Map

| File | Responsibility |
|------|---------------|
| `package.json` | pnpm project config, scripts, deps |
| `vite.config.ts` | Vite + Vitest config |
| `tsconfig.json` | TypeScript strict config |
| `index.html` | Vite entry point |
| `src/types.ts` | `Board` interface |
| `src/hooks/useBoards.ts` | localStorage CRUD, export, import |
| `src/hooks/useTheme.ts` | Theme detection, toggle, persistence |
| `src/components/Dashboard.tsx` | Board grid, create, rename, delete, import |
| `src/components/Canvas.tsx` | Full-screen Excalidraw editor, auto-save, export |
| `src/App.tsx` | View switcher, theme toggle button |
| `src/index.css` | Global styles + dark mode CSS vars |
| `src/main.tsx` | React root mount |
| `src/hooks/useBoards.test.ts` | useBoards unit tests |
| `src/hooks/useTheme.test.ts` | useTheme unit tests |

---

## Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `index.html`
- Create: `src/main.tsx`

- [ ] **Step 1: Initialise the project**

```bash
cd /Users/damien/code/apps/wisp-whiteboard
pnpm init
```

- [ ] **Step 2: Install dependencies**

```bash
pnpm add react react-dom @excalidraw/excalidraw
pnpm add -D vite @vitejs/plugin-react typescript @types/react @types/react-dom vitest @vitest/ui jsdom @testing-library/react
```

- [ ] **Step 3: Write `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
```

- [ ] **Step 4: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- [ ] **Step 5: Write `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Wisp Whiteboard</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Write `src/main.tsx`**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 7: Add scripts to `package.json`**

Replace the generated `package.json` with:

```json
{
  "name": "wisp-whiteboard",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:ui": "vitest --ui"
  },
  "dependencies": {
    "@excalidraw/excalidraw": "latest",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@testing-library/react": "^16.0.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "@vitest/ui": "^2.0.0",
    "jsdom": "^25.0.0",
    "typescript": "^5.5.3",
    "vite": "^5.4.1",
    "vitest": "^2.0.0"
  }
}
```

- [ ] **Step 8: Verify dev server starts**

```bash
pnpm dev
```

Expected: Vite prints a localhost URL. Stop with Ctrl-C.

- [ ] **Step 9: Commit**

```bash
git init
git add .
git commit -m "chore: scaffold Vite + React + TypeScript project"
```

---

## Task 2: Types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Write `src/types.ts`**

```ts
import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { AppState } from '@excalidraw/excalidraw/types/types'

export interface Board {
  id: string
  name: string
  updatedAt: number
  elements: readonly ExcalidrawElement[]
  appState: Partial<AppState>
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
pnpm exec tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/types.ts
git commit -m "feat: add Board type"
```

---

## Task 3: `useBoards` hook — tests first

**Files:**
- Create: `src/hooks/useBoards.test.ts`
- Create: `src/hooks/useBoards.ts`

- [ ] **Step 1: Write failing tests in `src/hooks/useBoards.test.ts`**

```ts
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
    createObjectURL.mockImplementation((b: Blob) => { captured = b; return 'blob:mock' })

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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
pnpm test
```

Expected: multiple failures — `useBoards` not found.

- [ ] **Step 3: Write `src/hooks/useBoards.ts`**

```ts
import { useState } from 'react'
import type { Board } from '../types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { AppState } from '@excalidraw/excalidraw/types/types'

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

  function update(next: Board[]): void {
    persist(next)
    setBoards(next)
  }

  function createBoard(name: string): Board {
    const board: Board = {
      id: crypto.randomUUID(),
      name,
      updatedAt: Date.now(),
      elements: [],
      appState: {},
    }
    update([board, ...boards])
    return board
  }

  function deleteBoard(id: string): void {
    update(boards.filter(b => b.id !== id))
  }

  function renameBoard(id: string, name: string): void {
    update(boards.map(b => b.id === id ? { ...b, name, updatedAt: Date.now() } : b))
  }

  function saveBoard(
    id: string,
    elements: readonly ExcalidrawElement[],
    appState: Partial<AppState>,
  ): void {
    update(boards.map(b =>
      b.id === id ? { ...b, elements, appState, updatedAt: Date.now() } : b,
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
    const name = file.name.replace(/\.excalidraw$/, '')
    const board: Board = {
      id: crypto.randomUUID(),
      name,
      updatedAt: Date.now(),
      elements: json.elements ?? [],
      appState: json.appState ?? {},
    }
    update([board, ...boards])
  }

  return { boards, createBoard, deleteBoard, renameBoard, saveBoard, exportBoard, importBoard }
}
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
pnpm test
```

Expected: all `useBoards` tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useBoards.ts src/hooks/useBoards.test.ts
git commit -m "feat: add useBoards hook with localStorage persistence"
```

---

## Task 4: `useTheme` hook — tests first

**Files:**
- Create: `src/hooks/useTheme.test.ts`
- Create: `src/hooks/useTheme.ts`

- [ ] **Step 1: Write failing tests in `src/hooks/useTheme.test.ts`**

```ts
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
```

- [ ] **Step 2: Run tests — expect failures**

```bash
pnpm test
```

Expected: `useTheme` not found.

- [ ] **Step 3: Write `src/hooks/useTheme.ts`**

```ts
import { useState, useEffect } from 'react'

type Theme = 'light' | 'dark'
const STORAGE_KEY = 'theme'

function getInitialTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY) as Theme | null
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    function handler(e: MediaQueryListEvent) {
      if (localStorage.getItem(STORAGE_KEY)) return
      setTheme(e.matches ? 'dark' : 'light')
    }
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  function toggleTheme() {
    setTheme(prev => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark'
      localStorage.setItem(STORAGE_KEY, next)
      return next
    })
  }

  return { theme, toggleTheme }
}
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
pnpm test
```

Expected: all `useTheme` and `useBoards` tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useTheme.ts src/hooks/useTheme.test.ts
git commit -m "feat: add useTheme hook with system preference detection"
```

---

## Task 5: Global styles

**Files:**
- Create: `src/index.css`

- [ ] **Step 1: Write `src/index.css`**

```css
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:root {
  --bg: #ffffff;
  --surface: #f4f4f5;
  --border: #e4e4e7;
  --text: #18181b;
  --text-muted: #71717a;
  --accent: #4f46e5;
  --danger: #ef4444;
  --radius: 8px;
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

[data-theme="dark"] {
  --bg: #09090b;
  --surface: #18181b;
  --border: #27272a;
  --text: #fafafa;
  --text-muted: #a1a1aa;
  --accent: #818cf8;
  --danger: #f87171;
  --shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}

body {
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 14px;
  line-height: 1.5;
}

button {
  cursor: pointer;
  font: inherit;
  border: none;
  background: none;
}

input {
  font: inherit;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/index.css
git commit -m "feat: add global styles with light/dark CSS variables"
```

---

## Task 6: `Dashboard` component

**Files:**
- Create: `src/components/Dashboard.tsx`

- [ ] **Step 1: Write `src/components/Dashboard.tsx`**

```tsx
import { useRef, useState } from 'react'
import type { Board } from '../types'

interface Props {
  boards: Board[]
  onOpen: (id: string) => void
  onCreate: (name: string) => void
  onDelete: (id: string) => void
  onRename: (id: string, name: string) => void
  onImport: (file: File) => Promise<void>
}

function relativeTime(ms: number): string {
  const diff = Date.now() - ms
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function Dashboard({ boards, onOpen, onCreate, onDelete, onRename, onImport }: Props) {
  const importRef = useRef<HTMLInputElement>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  function handleCreate() {
    onCreate('Untitled')
  }

  function handleImportClick() {
    importRef.current?.click()
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) onImport(file)
    e.target.value = ''
  }

  function startRename(board: Board) {
    setEditingId(board.id)
    setEditingName(board.name)
  }

  function commitRename(id: string) {
    const trimmed = editingName.trim()
    if (trimmed) onRename(id, trimmed)
    setEditingId(null)
  }

  function handleRenameKey(e: React.KeyboardEvent, id: string) {
    if (e.key === 'Enter') commitRename(id)
    if (e.key === 'Escape') setEditingId(null)
  }

  return (
    <div style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 600, flex: 1 }}>Wisp Whiteboard</h1>
        <input
          ref={importRef}
          type="file"
          accept=".excalidraw"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button
          onClick={handleImportClick}
          style={{
            padding: '6px 14px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            background: 'var(--surface)',
            color: 'var(--text)',
          }}
        >
          Import
        </button>
        <button
          onClick={handleCreate}
          style={{
            padding: '6px 14px',
            borderRadius: 'var(--radius)',
            background: 'var(--accent)',
            color: '#fff',
          }}
        >
          New Board
        </button>
      </div>

      {boards.length === 0 && (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '48px' }}>
          No boards yet. Create one to get started.
        </p>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '12px',
      }}>
        {boards.map(board => (
          <div
            key={board.id}
            onClick={() => onOpen(board.id)}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '16px',
              cursor: 'pointer',
              boxShadow: 'var(--shadow)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {editingId === board.id ? (
              <input
                autoFocus
                value={editingName}
                onChange={e => setEditingName(e.target.value)}
                onBlur={() => commitRename(board.id)}
                onKeyDown={e => handleRenameKey(e, board.id)}
                onClick={e => e.stopPropagation()}
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  border: '1px solid var(--accent)',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  width: '100%',
                }}
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {board.name}
                </span>
                <button
                  onClick={e => { e.stopPropagation(); startRename(board) }}
                  title="Rename"
                  style={{ color: 'var(--text-muted)', fontSize: '12px', padding: '2px' }}
                >
                  ✎
                </button>
              </div>
            )}
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {relativeTime(board.updatedAt)}
            </span>
            <button
              onClick={e => { e.stopPropagation(); onDelete(board.id) }}
              style={{ alignSelf: 'flex-end', color: 'var(--danger)', fontSize: '12px', marginTop: '4px' }}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
pnpm exec tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/Dashboard.tsx
git commit -m "feat: add Dashboard component"
```

---

## Task 7: `Canvas` component

**Files:**
- Create: `src/components/Canvas.tsx`

- [ ] **Step 1: Write `src/components/Canvas.tsx`**

```tsx
import { useCallback, useEffect, useRef, useState } from 'react'
import { Excalidraw } from '@excalidraw/excalidraw'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types'
import type { AppState, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types/types'
import type { Board } from '../types'

interface Props {
  board: Board
  onBack: () => void
  onSave: (id: string, elements: readonly ExcalidrawElement[], appState: Partial<AppState>) => void
  onRename: (id: string, name: string) => void
  onExport: (id: string) => void
  theme: 'light' | 'dark'
}

export function Canvas({ board, onBack, onSave, onRename, onExport, theme }: Props) {
  const [editingName, setEditingName] = useState(false)
  const [nameValue, setNameValue] = useState(board.name)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null)

  useEffect(() => {
    setNameValue(board.name)
  }, [board.name])

  const handleChange = useCallback(
    (elements: readonly ExcalidrawElement[], appState: AppState) => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        onSave(board.id, elements, appState)
      }, 500)
    },
    [board.id, onSave],
  )

  function commitName() {
    const trimmed = nameValue.trim()
    if (trimmed && trimmed !== board.name) onRename(board.id, trimmed)
    setEditingName(false)
  }

  function handleNameKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') commitName()
    if (e.key === 'Escape') { setNameValue(board.name); setEditingName(false) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '8px 16px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg)',
        zIndex: 10,
      }}>
        <button onClick={onBack} style={{ color: 'var(--text-muted)', fontSize: '18px' }} title="Back">
          ←
        </button>
        {editingName ? (
          <input
            autoFocus
            value={nameValue}
            onChange={e => setNameValue(e.target.value)}
            onBlur={commitName}
            onKeyDown={handleNameKey}
            style={{
              fontSize: '14px',
              fontWeight: 600,
              border: '1px solid var(--accent)',
              borderRadius: '4px',
              padding: '2px 8px',
              background: 'var(--bg)',
              color: 'var(--text)',
            }}
          />
        ) : (
          <span
            onClick={() => setEditingName(true)}
            style={{ fontWeight: 600, cursor: 'text', flex: 1 }}
            title="Click to rename"
          >
            {board.name}
          </span>
        )}
        <button
          onClick={() => onExport(board.id)}
          style={{
            padding: '4px 12px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            background: 'var(--surface)',
            color: 'var(--text)',
            marginLeft: 'auto',
          }}
        >
          Export
        </button>
      </div>
      <div style={{ flex: 1 }}>
        <Excalidraw
          excalidrawAPI={api => { apiRef.current = api }}
          initialData={{ elements: board.elements, appState: board.appState }}
          onChange={handleChange}
          theme={theme}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
pnpm exec tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/Canvas.tsx
git commit -m "feat: add Canvas component with auto-save and export"
```

---

## Task 8: `App.tsx` — wire it all together

**Files:**
- Create: `src/App.tsx`

- [ ] **Step 1: Write `src/App.tsx`**

```tsx
import { useState } from 'react'
import { useBoards } from './hooks/useBoards'
import { useTheme } from './hooks/useTheme'
import { Dashboard } from './components/Dashboard'
import { Canvas } from './components/Canvas'

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { boards, createBoard, deleteBoard, renameBoard, saveBoard, exportBoard, importBoard } = useBoards()
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null)

  const activeBoard = activeBoardId !== null ? boards.find(b => b.id === activeBoardId) ?? null : null

  function handleCreate(name: string) {
    const board = createBoard(name)
    setActiveBoardId(board.id)
  }

  return (
    <>
      <button
        onClick={toggleTheme}
        title="Toggle theme"
        style={{
          position: 'fixed',
          top: '12px',
          right: '16px',
          zIndex: 100,
          fontSize: '18px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-muted)',
        }}
      >
        {theme === 'dark' ? '☀' : '☾'}
      </button>

      {activeBoard === null ? (
        <Dashboard
          boards={boards}
          onOpen={setActiveBoardId}
          onCreate={handleCreate}
          onDelete={deleteBoard}
          onRename={renameBoard}
          onImport={importBoard}
        />
      ) : (
        <Canvas
          board={activeBoard}
          onBack={() => setActiveBoardId(null)}
          onSave={saveBoard}
          onRename={renameBoard}
          onExport={exportBoard}
          theme={theme}
        />
      )}
    </>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
pnpm exec tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Run all tests**

```bash
pnpm test
```

Expected: all tests pass.

- [ ] **Step 4: Start dev server and smoke-test manually**

```bash
pnpm dev
```

Verify in browser:
- Dashboard renders with "New Board" and "Import" buttons
- Theme toggle switches light/dark
- "New Board" opens Canvas
- Drawing on canvas, going back, reopening — drawing persists
- Rename works from both Dashboard and Canvas
- Delete removes a board
- Export downloads a `.excalidraw` file
- Import adds that file as a new board

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire App with view switching and theme toggle"
```

---

## Task 9: Build verification

**Files:** none new

- [ ] **Step 1: Run production build**

```bash
pnpm build
```

Expected: `dist/` created, no TypeScript or build errors.

- [ ] **Step 2: Preview production build**

```bash
pnpm preview
```

Expected: app loads at the preview URL, all features work identically to dev.

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "chore: verify production build"
```
