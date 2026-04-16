# Rust Syntax Badge — Design Spec

**Date:** 2026-04-16
**Status:** Approved

## Overview

When a user finishes editing a text element on the Excalidraw canvas, the app parses the text as Rust syntax using tree-sitter WASM. If the text is valid (no parse errors), a small green dot-check badge appears at the lower-right corner of that text element. The badge is a live decoration — not persisted, recalculated per session.

## Scope

- Triggers: any Excalidraw text element committed (editing ended)
- Badge: 14×14px green circle with a ✓, positioned at the element's lower-right corner
- Persistence: none — live overlay only, gone on reload
- Parser: tree-sitter WASM with the official Rust grammar
- Valid input: any valid Rust syntax (expressions, statements, items) with leniency rules applied

## Components

### `src/hooks/useRustValidator.ts` (new)

Manages the tree-sitter parser lifecycle.

- Initializes `web-tree-sitter` once on mount, loading `/tree-sitter.wasm` and `/tree-sitter-rust.wasm` from `public/`
- Exposes `{ validate: (text: string) => boolean, ready: boolean }`
- `validate` returns `false` if the parser is not yet ready
- Before parsing: applies leniency rules (see below), then checks the resulting tree for ERROR nodes — no errors → `true`

### `src/components/RustBadgeOverlay.tsx` (new)

Renders the badge overlay.

- Props: `elements: readonly ExcalidrawElement[]`, `validIds: Set<string>`, `appState: AppState`
- Renders a `position: absolute; inset: 0; pointer-events: none; overflow: hidden` container over the Excalidraw canvas area
- For each element ID in `validIds`, computes screen position and renders a 14×14px circular green badge

**Coordinate math (scene → screen):**

```ts
const z = appState.zoom.value
const badgeX = element.x * z + appState.scrollX + element.width * z - 6
const badgeY = element.y * z + appState.scrollY + element.height * z - 6
// -6 = half the 14px dot diameter, to sit on the corner
```

### `src/components/Canvas.tsx` (modified)

- Adds `validIds: Set<string>` state
- Adds `prevEditingIdRef: React.MutableRefObject<string | null>` to track the previously-editing element
- On every `onChange(elements, appState)`:
  1. **Detect commit:** if `prevEditingIdRef.current !== null` and `appState.editingElement === null`, a text element was just committed; find it by ID and run `validate(element.text)`
  2. **Update validIds:** add or remove the ID based on validation result
  3. **Prune deleted IDs:** remove any IDs from `validIds` not present in current `elements`
  4. **Update ref:** set `prevEditingIdRef.current = appState.editingElement?.id ?? null`
- Renders `<RustBadgeOverlay>` inside the canvas container, positioned absolutely over the Excalidraw area

## Leniency Rules

Applied to text before parsing, in order:

1. Trim leading and trailing whitespace
2. Strip all trailing semicolons (e.g. `let x = 5;;` → `let x = 5`)
3. If the result is empty → return `false` (no badge)

## Dependencies

```
npm install web-tree-sitter
```

WASM files to copy into `public/`:
- `node_modules/web-tree-sitter/tree-sitter.wasm` → `public/tree-sitter.wasm`
- Rust grammar prebuilt WASM from `tree-sitter-rust` npm package → `public/tree-sitter-rust.wasm`

A Vite `vite.config.ts` adjustment may be needed to serve `.wasm` files with the correct MIME type (`application/wasm`).

## Error Handling

- If WASM fails to load: log to console, `ready` stays `false`, feature silently absent
- If `validate` throws: catch, return `false`, no badge shown
- Elements deleted while having a valid badge: pruned from `validIds` on next `onChange`

## Out of Scope

- Persisting badge state across sessions
- Showing an error indicator for invalid syntax (only the positive case is shown)
- Multi-line or partial editing feedback (only on commit)
