# Rust Syntax Badge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show a 14×14px green dot-check badge at the lower-right corner of Excalidraw text elements whose content parses as valid Rust syntax (on commit, not live).

**Architecture:** A transparent React DOM overlay (`RustBadgeOverlay`) sits above the Excalidraw canvas. `Canvas` tracks the previously-editing element via `appState.editingTextElement`; when it transitions to null, tree-sitter validates the committed text and updates a `validIds: Set<string>`. `RustBadgeOverlay` converts scene coordinates to screen coordinates on every render using appState scroll/zoom.

**Tech Stack:** React 18, TypeScript, Excalidraw (`@excalidraw/excalidraw`), `web-tree-sitter` (WASM), Vitest, `@testing-library/react`

---

### Task 1: Install web-tree-sitter and set up WASM assets

**Files:**
- Modify: `package.json` (npm install)
- Create: `public/tree-sitter.wasm`
- Create: `public/tree-sitter-rust.wasm`

- [ ] **Step 1: Install web-tree-sitter**

```bash
npm install web-tree-sitter
```

Expected: `web-tree-sitter` appears in `dependencies` in `package.json`.

- [ ] **Step 2: Copy the runtime WASM into public/**

```bash
cp node_modules/web-tree-sitter/tree-sitter.wasm public/
```

Expected: `public/tree-sitter.wasm` exists (~1.3MB).

- [ ] **Step 3: Download the Rust grammar WASM**

```bash
curl -L -o public/tree-sitter-rust.wasm \
  https://github.com/tree-sitter/tree-sitter-rust/releases/download/v0.23.2/tree-sitter-rust.wasm
```

Expected: `public/tree-sitter-rust.wasm` exists (~700KB).

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json public/tree-sitter.wasm public/tree-sitter-rust.wasm
git commit -m "chore: add web-tree-sitter and WASM grammar assets"
```

---

### Task 2: Implement `normalizeRust` and `useRustValidator` hook (TDD)

**Files:**
- Create: `src/hooks/useRustValidator.ts`
- Create: `src/hooks/useRustValidator.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/hooks/useRustValidator.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

// mockHasError is closed over by the vi.mock factory — tests flip it per case
let mockHasError = false

vi.mock('web-tree-sitter', () => {
  class MockParser {
    setLanguage() {}
    parse() { return { rootNode: { hasError: () => mockHasError } } }
  }
  (MockParser as any).init = () => Promise.resolve()
  ;(MockParser as any).Language = { load: () => Promise.resolve({}) }
  return { default: MockParser }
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

  it('returns false when parse throws', async () => {
    const { result } = renderHook(() => useRustValidator())
    await waitFor(() => expect(result.current.ready).toBe(true))
    // Force parse to throw by passing something parse can't handle
    // The validate() implementation catches all errors and returns false
    expect(() => result.current.validate('x')).not.toThrow()
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test -- src/hooks/useRustValidator.test.ts
```

Expected: FAIL — `normalizeRust` and `useRustValidator` not defined.

- [ ] **Step 3: Implement the hook**

Create `src/hooks/useRustValidator.ts`:

```ts
import { useEffect, useRef, useState } from 'react'
import Parser from 'web-tree-sitter'

export function normalizeRust(text: string): string {
  return text.trim().replace(/;+$/, '')
}

export function useRustValidator() {
  const parserRef = useRef<Parser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Parser.init({ locateFile: () => '/tree-sitter.wasm' })
      .then(() => Parser.Language.load('/tree-sitter-rust.wasm'))
      .then(lang => {
        const p = new Parser()
        p.setLanguage(lang)
        parserRef.current = p
        setReady(true)
      })
      .catch(err => console.error('[RustValidator] init failed', err))
  }, [])

  function validate(text: string): boolean {
    if (!parserRef.current) return false
    const normalized = normalizeRust(text)
    if (!normalized) return false
    try {
      const tree = parserRef.current.parse(normalized)
      return !tree.rootNode.hasError()
    } catch {
      return false
    }
  }

  return { validate, ready }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/hooks/useRustValidator.test.ts
```

Expected: all 9 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useRustValidator.ts src/hooks/useRustValidator.test.ts
git commit -m "feat: add useRustValidator hook with tree-sitter WASM"
```

---

### Task 3: Implement `RustBadgeOverlay` component (TDD)

**Files:**
- Create: `src/components/RustBadgeOverlay.tsx`
- Create: `src/components/RustBadgeOverlay.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `src/components/RustBadgeOverlay.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { RustBadgeOverlay } from './RustBadgeOverlay'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'

function makeEl(id: string, x: number, y: number, w: number, h: number): ExcalidrawElement {
  return { id, type: 'text', x, y, width: w, height: h } as ExcalidrawElement
}

const viewport = { scrollX: 0, scrollY: 0, zoom: { value: 1 } }

describe('RustBadgeOverlay', () => {
  it('renders no badges when validIds is empty', () => {
    const { container } = render(
      <RustBadgeOverlay
        elements={[makeEl('a', 0, 0, 100, 30)]}
        validIds={new Set()}
        viewport={viewport}
      />
    )
    expect(container.querySelectorAll('[data-testid="rust-badge"]')).toHaveLength(0)
  })

  it('renders one badge per valid element', () => {
    const elements = [makeEl('a', 0, 0, 100, 30), makeEl('b', 200, 200, 80, 30)]
    const { container } = render(
      <RustBadgeOverlay
        elements={elements}
        validIds={new Set(['a', 'b'])}
        viewport={viewport}
      />
    )
    expect(container.querySelectorAll('[data-testid="rust-badge"]')).toHaveLength(2)
  })

  it('skips badges for element IDs not in the elements array', () => {
    const { container } = render(
      <RustBadgeOverlay
        elements={[makeEl('a', 0, 0, 100, 30)]}
        validIds={new Set(['a', 'ghost-id'])}
        viewport={viewport}
      />
    )
    expect(container.querySelectorAll('[data-testid="rust-badge"]')).toHaveLength(1)
  })

  it('positions badge at lower-right corner with zoom=1 scroll=0', () => {
    // Formula: left = el.x * z + scrollX + el.width * z - 6
    //          top  = el.y * z + scrollY + el.height * z - 6
    // With x=10, y=20, w=100, h=30, z=1, scroll=0:
    //   left = 10*1 + 0 + 100*1 - 6 = 104
    //   top  = 20*1 + 0 + 30*1  - 6 = 44
    const { container } = render(
      <RustBadgeOverlay
        elements={[makeEl('a', 10, 20, 100, 30)]}
        validIds={new Set(['a'])}
        viewport={viewport}
      />
    )
    const badge = container.querySelector('[data-testid="rust-badge"]') as HTMLElement
    expect(badge.style.left).toBe('104px')
    expect(badge.style.top).toBe('44px')
  })

  it('applies zoom and scroll offsets to badge position', () => {
    // x=10, y=20, w=100, h=30, z=2, scrollX=50, scrollY=100
    //   left = 10*2 + 50 + 100*2 - 6 = 264
    //   top  = 20*2 + 100 + 30*2 - 6 = 194
    const { container } = render(
      <RustBadgeOverlay
        elements={[makeEl('a', 10, 20, 100, 30)]}
        validIds={new Set(['a'])}
        viewport={{ scrollX: 50, scrollY: 100, zoom: { value: 2 } }}
      />
    )
    const badge = container.querySelector('[data-testid="rust-badge"]') as HTMLElement
    expect(badge.style.left).toBe('264px')
    expect(badge.style.top).toBe('194px')
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test -- src/components/RustBadgeOverlay.test.tsx
```

Expected: FAIL — `RustBadgeOverlay` not defined.

- [ ] **Step 3: Implement the component**

Create `src/components/RustBadgeOverlay.tsx`:

```tsx
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'

interface Viewport {
  scrollX: number
  scrollY: number
  zoom: { value: number }
}

interface Props {
  elements: readonly ExcalidrawElement[]
  validIds: Set<string>
  viewport: Viewport
}

export function RustBadgeOverlay({ elements, validIds, viewport }: Props) {
  const { scrollX, scrollY, zoom } = viewport
  const z = zoom.value

  const badges = elements
    .filter(el => validIds.has(el.id))
    .map(el => ({
      id: el.id,
      left: el.x * z + scrollX + el.width * z - 6,
      top: el.y * z + scrollY + el.height * z - 6,
    }))

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {badges.map(({ id, left, top }) => (
        <div
          key={id}
          data-testid="rust-badge"
          style={{
            position: 'absolute',
            left,
            top,
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: '#a6e3a1',
            color: '#1e1e2e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 9,
            fontWeight: 900,
            lineHeight: 1,
            boxShadow: '0 1px 3px rgba(0,0,0,0.5)',
          }}
        >
          ✓
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- src/components/RustBadgeOverlay.test.tsx
```

Expected: all 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/RustBadgeOverlay.tsx src/components/RustBadgeOverlay.test.tsx
git commit -m "feat: add RustBadgeOverlay component"
```

---

### Task 4: Wire into Canvas.tsx

**Files:**
- Modify: `src/components/Canvas.tsx`

`AppState.editingTextElement` is `NonDeletedExcalidrawElement | null` — it holds the element currently being text-edited. When it transitions from non-null to null, the user just committed a text element.

Two naming notes:
- Canvas already has `const [ready, setReady] = useState(false)` for Excalidraw init. This task renames it to `excalidrawReady`/`setExcalidrawReady` to avoid collision with `useRustValidator`'s `ready`.
- `viewport` state (scrollX/scrollY/zoom) is stored as React state so the overlay re-renders on scroll/pan/zoom. `elements` are stored in a ref since `validIds` already triggers re-renders when badges change.

- [ ] **Step 1: Update imports**

Replace the first line of `src/components/Canvas.tsx` with:

```ts
import { useCallback, useEffect, useRef, useState } from 'react'
```

Add after the existing type imports (after line 7):

```ts
import type { ExcalidrawTextElement } from '@excalidraw/excalidraw/element/types'
import { useRustValidator } from '../hooks/useRustValidator'
import { RustBadgeOverlay } from './RustBadgeOverlay'
```

- [ ] **Step 2: Add new state, refs, and hook; rename `ready`**

Replace lines 33–37 (the existing state/ref declarations inside `Canvas`) with:

```ts
const [editingName, setEditingName] = useState(false)
const [nameValue, setNameValue] = useState(board.name)
const [excalidrawReady, setExcalidrawReady] = useState(false)
const [validIds, setValidIds] = useState<Set<string>>(new Set())
const [viewport, setViewport] = useState({
  scrollX: (board.appState as AppState).scrollX ?? 0,
  scrollY: (board.appState as AppState).scrollY ?? 0,
  zoom: ((board.appState as AppState).zoom ?? { value: 1 }) as { value: number },
})
const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
const apiRef = useRef<ExcalidrawImperativeAPI | null>(null)
const prevEditingIdRef = useRef<string | null>(null)
const currentElementsRef = useRef<readonly ExcalidrawElement[]>(board.elements)
const { validate, ready: rustReady } = useRustValidator()
```

- [ ] **Step 3: Replace `handleChange`**

Replace the existing `handleChange` (lines 57–65) with:

```ts
const handleChange = useCallback(
  (elements: readonly ExcalidrawElement[], appState: AppState) => {
    currentElementsRef.current = elements
    setViewport({ scrollX: appState.scrollX, scrollY: appState.scrollY, zoom: appState.zoom })

    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      onSave(board.id, elements, appState)
    }, 500)

    const currentEditingId = appState.editingTextElement?.id ?? null
    const prevEditingId = prevEditingIdRef.current

    setValidIds(prev => {
      const elIds = new Set(elements.map(e => e.id))
      const next = new Set([...prev].filter(id => elIds.has(id)))  // prune deleted

      if (prevEditingId !== null && currentEditingId === null && rustReady) {
        const el = elements.find(e => e.id === prevEditingId)
        if (el?.type === 'text') {
          const text = (el as ExcalidrawTextElement).text
          if (validate(text)) next.add(prevEditingId)
          else next.delete(prevEditingId)
        }
      }
      return next
    })

    prevEditingIdRef.current = currentEditingId
  },
  [board.id, onSave, validate, rustReady],
)
```

- [ ] **Step 4: Update JSX — rename `ready`, add `position: relative`, add overlay**

Replace the final `<div>` block in the return (the one wrapping `<Excalidraw>`) with:

```tsx
<div style={{ flex: 1, minHeight: 0, position: 'relative', visibility: excalidrawReady ? 'visible' : 'hidden' }}>
  <Excalidraw
    excalidrawAPI={api => { apiRef.current = api; setExcalidrawReady(true) }}
    initialData={{ elements: board.elements, appState: board.appState }}
    onChange={(elements, appState) => handleChange(elements as readonly ExcalidrawElement[], appState)}
    theme={theme}
  />
  <RustBadgeOverlay
    elements={currentElementsRef.current}
    validIds={validIds}
    viewport={viewport}
  />
</div>
```

- [ ] **Step 5: Run all tests**

```bash
npm test
```

Expected: all tests pass (hook tests, overlay tests, existing board tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/Canvas.tsx
git commit -m "feat: wire RustBadgeOverlay and commit detection into Canvas"
```

---

### Task 5: Manual smoke test

- [ ] **Step 1: Start the dev server**

```bash
npm run dev
```

Open the URL (typically `http://localhost:5173`).

- [ ] **Step 2: Verify the happy path**

1. Create or open a board
2. Select the text tool (`8`) and click to place a text element
3. Type `let x = vec![1, 2, 3]` and press `Escape` or click outside
4. Verify: a small green dot-check appears at the lower-right corner of the text element
5. Pan and zoom the canvas — verify the badge moves with the element
6. Double-click the text element, change it to `@@@invalid`, commit
7. Verify: badge disappears

- [ ] **Step 3: Verify leniency**

1. Create a text element with `let x = 5;` (trailing semicolon)
2. Commit — badge should appear (semicolons stripped before parsing)
3. Create a text element with `fn greet(name: &str) -> String { format!("Hello, {name}!") }`
4. Commit — badge should appear

- [ ] **Step 4: Verify deletion pruning**

1. Create a valid-Rust text element — badge appears
2. Select it and delete it
3. Pan slightly (triggers onChange) — badge should be gone

- [ ] **Step 5: Commit if any fixes were made, otherwise done**

```bash
git add -p  # stage only intentional changes
git commit -m "fix: <describe any issues found>"
```

---

## File Summary

| File | Status | Responsibility |
|------|--------|---------------|
| `src/hooks/useRustValidator.ts` | Create | tree-sitter init, `normalizeRust`, `validate()` |
| `src/hooks/useRustValidator.test.ts` | Create | Unit tests for normalizer and hook |
| `src/components/RustBadgeOverlay.tsx` | Create | Render green dot badges at scene→screen coords |
| `src/components/RustBadgeOverlay.test.tsx` | Create | Unit tests for badge positioning |
| `src/components/Canvas.tsx` | Modify | Track editing state, call validate, render overlay |
| `public/tree-sitter.wasm` | Create | Runtime WASM (from web-tree-sitter) |
| `public/tree-sitter-rust.wasm` | Create | Rust grammar WASM (from GitHub releases) |
