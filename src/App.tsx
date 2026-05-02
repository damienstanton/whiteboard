import { lazy, Suspense, useState } from 'react'
import { useBoards } from './hooks/useBoards'
import { useTheme } from './hooks/useTheme'
import { Dashboard } from './components/Dashboard'

const Canvas = lazy(() => import('./components/Canvas').then(m => ({ default: m.Canvas })))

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
      {activeBoard === null ? (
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
          <Dashboard
            boards={boards}
            onOpen={setActiveBoardId}
            onCreate={handleCreate}
            onDelete={deleteBoard}
            onRename={renameBoard}
            onImport={importBoard}
          />
        </>
      ) : (
        <Suspense fallback={null}>
          <Canvas
            board={activeBoard}
            onBack={() => setActiveBoardId(null)}
            onSave={saveBoard}
            onRename={renameBoard}
            onExport={exportBoard}
            onToggleTheme={toggleTheme}
            theme={theme}
          />
        </Suspense>
      )}
    </>
  )
}
