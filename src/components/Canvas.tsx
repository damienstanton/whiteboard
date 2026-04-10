import { useCallback, useEffect, useRef, useState } from 'react'
import { Excalidraw } from '@excalidraw/excalidraw'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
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

  useEffect(() => {
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current) }
  }, [])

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
          onChange={(elements, appState) => handleChange(elements as readonly ExcalidrawElement[], appState)}
          theme={theme}
        />
      </div>
    </div>
  )
}
