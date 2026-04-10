# Wisp Whiteboard — Design Spec

**Date:** 2026-04-10

## Overview

A static single-page app built with Vite + React 18 + TypeScript that lets users create, manage, and edit multiple Excalidraw whiteboards. Boards persist in browser localStorage with export/import as a file-based escape hatch. Light/dark mode follows system preference with a manual toggle override.

---

## Stack

- **Build:** Vite
- **Language:** TypeScript (strict)
- **Package manager:** pnpm
- **Runtime deps:** `react`, `react-dom`, `@excalidraw/excalidraw`
- **Test:** Vitest

No router. No state management library. No other runtime dependencies.

---

## Architecture

Three layers:

1. **Hooks** — all logic, storage, and side effects
2. **Views** — `Dashboard` and `Canvas`, thin presentational components
3. **`App.tsx`** — view switcher + theme toggle

`App.tsx` holds `activeBoardId: string | null`. When `null`, renders `<Dashboard>`. When set, renders `<Canvas boardId={activeBoardId}>`.

---

## Data Model

```ts
interface Board {
  id: string;                        // crypto.randomUUID()
  name: string;
  updatedAt: number;                 // Date.now()
  elements: ExcalidrawElement[];
  appState: Partial<AppState>;       // viewport, scroll, zoom
}
```

Stored in localStorage under the key `"boards"` as a serialized JSON array. On read, the array is parsed and sorted by `updatedAt` descending.

Export format: standard `.excalidraw` JSON (compatible with excalidraw.com). Import reads a `.excalidraw` file and adds it as a new board with a fresh `id` and `updatedAt`.

---

## File Structure

```
src/
  App.tsx
  types.ts
  components/
    Dashboard.tsx
    Canvas.tsx
  hooks/
    useBoards.ts
    useTheme.ts
```

---

## Components

### `App.tsx`
- Holds `activeBoardId: string | null` state
- Renders `<Dashboard>` or `<Canvas>` depending on active board
- Renders theme toggle button (top-right, always visible)
- Passes `theme` from `useTheme` down to both views

### `Dashboard.tsx`
- Grid of board cards sorted by `updatedAt` descending
- Each card shows: board name, relative last-updated time
- Each card has: click to open, inline rename (click name to edit), delete button
- Top bar: app title, "New Board" button, "Import" button
- "New Board" creates a board and immediately opens it in Canvas

### `Canvas.tsx`
- Props: `boardId: string`, `onBack: () => void`, `theme: 'light' | 'dark'`
- Full-screen `<Excalidraw>` component
- Loads board via `useBoards`, falls back gracefully if board not found
- `onChange` handler debounced 500ms — calls `saveBoard` on each change
- Top bar (minimal): back arrow calls `onBack`, board name (editable inline via `renameBoard`), export button
- Passes `theme` prop to `<Excalidraw>`

---

## Hooks

### `useBoards.ts`

```ts
interface UseBoardsReturn {
  boards: Board[];
  createBoard: (name: string) => Board;
  deleteBoard: (id: string) => void;
  renameBoard: (id: string, name: string) => void;
  saveBoard: (id: string, elements: ExcalidrawElement[], appState: Partial<AppState>) => void;
  exportBoard: (id: string) => void;          // triggers .excalidraw file download
  importBoard: (file: File) => Promise<void>; // parses file, adds as new board
}
```

All mutations write the full updated array back to localStorage immediately.

### `useTheme.ts`

```ts
interface UseThemeReturn {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}
```

**Init logic:**
1. Check localStorage key `"theme"` — if set, use it (manual override)
2. Otherwise, read `window.matchMedia('(prefers-color-scheme: dark)').matches`
3. Subscribe to `matchMedia` `change` event — update theme if no manual override is stored

**Side effects:**
- Sets `document.documentElement.setAttribute('data-theme', theme)` on every change
- Manual toggle stores preference to localStorage and stops following system

**CSS:** `[data-theme="dark"]` selectors for overrides. Excalidraw receives `theme` prop directly.

---

## Testing

Vitest, focused on hook logic only. No component tests.

### `useBoards.test.ts`
- Create board — verify id, name, updatedAt, empty elements
- Delete board — verify removed from array
- Rename board — verify name updated, updatedAt bumped
- Save board — verify elements and appState persisted
- Export board — verify output matches `.excalidraw` format
- Import board — verify parsed board added with fresh id
- localStorage round-trip — serialize → deserialize → verify equality

### `useTheme.test.ts`
- System dark preference detected on init
- System light preference detected on init
- Manual toggle overrides system preference
- Manual override persisted to localStorage
- System changes propagate when no manual override stored
- System changes ignored when manual override stored
