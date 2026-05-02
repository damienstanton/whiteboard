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

  function commitRename(id: string, currentName: string) {
    const trimmed = editingName.trim()
    if (trimmed && trimmed !== currentName) onRename(id, trimmed)
    setEditingId(null)
  }

  function handleRenameKey(e: React.KeyboardEvent, id: string, currentName: string) {
    if (e.key === 'Enter') commitRename(id, currentName)
    if (e.key === 'Escape') setEditingId(null)
  }

  return (
    <div style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 600, flex: 1 }}>Damien's Whiteboard</h1>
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
        {boards.slice().sort((a, b) => b.updatedAt - a.updatedAt).map(board => (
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
                onBlur={() => commitRename(board.id, board.name)}
                onKeyDown={e => handleRenameKey(e, board.id, board.name)}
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
