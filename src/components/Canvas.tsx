import { useCallback, useEffect, useRef, useState } from 'react'
import '@excalidraw/excalidraw/index.css'
import { Excalidraw } from '@excalidraw/excalidraw'
import type { ExcalidrawElement, ExcalidrawTextElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, ExcalidrawImperativeAPI, ToolType } from '@excalidraw/excalidraw/types'
import type { Board } from '../types'
import { useRustValidator } from '../hooks/useRustValidator'
import { RustBadgeOverlay } from './RustBadgeOverlay'

const TOOL_KEYS: Partial<Record<string, ToolType>> = {
  '1': 'selection',
  '2': 'rectangle',
  '3': 'diamond',
  '4': 'ellipse',
  '5': 'arrow',
  '6': 'line',
  '7': 'freedraw',
  '8': 'text',
  '9': 'image',
  '0': 'hand',
}

interface Props {
  board: Board
  onBack: () => void
  onSave: (id: string, elements: readonly ExcalidrawElement[], appState: Partial<AppState>) => void
  onRename: (id: string, name: string) => void
  onExport: (id: string) => void
  onToggleTheme: () => void
  theme: 'light' | 'dark'
}

export function Canvas({ board, onBack, onSave, onRename, onExport, onToggleTheme, theme }: Props) {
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

  useEffect(() => {
    setNameValue(board.name)
  }, [board.name])

  useEffect(() => {
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
  }, [])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const tool = TOOL_KEYS[e.key]
      if (tool && apiRef.current) apiRef.current.setActiveTool({ type: tool })
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleChange = useCallback(
    (elements: readonly ExcalidrawElement[], appState: AppState) => {
      currentElementsRef.current = elements
      setViewport(prev => {
        const z = appState.zoom.value
        if (prev.scrollX === appState.scrollX && prev.scrollY === appState.scrollY && prev.zoom.value === z) return prev
        return { scrollX: appState.scrollX, scrollY: appState.scrollY, zoom: appState.zoom as { value: number } }
      })

      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        onSave(board.id, elements, appState)
      }, 500)

      const currentEditingId = appState.editingTextElement?.id ?? null
      const prevEditingId = prevEditingIdRef.current

      if (prevEditingId !== null && currentEditingId === null && rustReady) {
        const el = elements.find(e => e.id === prevEditingId && !e.isDeleted)
        if (el?.type === 'text') {
          const text = (el as ExcalidrawTextElement).text
          console.log('[badge] validating', JSON.stringify(text), '→', validate(text))
        } else {
          console.log('[badge] committed element is not text or not found', { prevEditingId, el })
        }
      }

      setValidIds(prev => {
        const elIds = new Set(elements.filter(e => !e.isDeleted).map(e => e.id))
        let changed = false
        const next = new Set(prev)

        for (const id of prev) {
          if (!elIds.has(id)) { next.delete(id); changed = true }
        }

        if (prevEditingId !== null && currentEditingId === null && rustReady) {
          const el = elements.find(e => e.id === prevEditingId && !e.isDeleted)
          if (el?.type === 'text') {
            const text = (el as ExcalidrawTextElement).text
            if (validate(text) && !next.has(prevEditingId)) { next.add(prevEditingId); changed = true }
            else if (!validate(text) && next.has(prevEditingId)) { next.delete(prevEditingId); changed = true }
          }
        }

        return changed ? next : prev
      })

      // Must stay below setValidIds: the functional updater closes over prevEditingId
      // (snapshot taken above). Moving this ref update earlier would make that snapshot stale.
      prevEditingIdRef.current = currentEditingId
    },
    [board.id, onSave, validate, rustReady],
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
        <button
          onClick={onToggleTheme}
          title="Toggle theme"
          style={{ fontSize: '18px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>
      </div>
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
    </div>
  )
}
