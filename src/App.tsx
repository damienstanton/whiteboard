import { lazy, Suspense, useState } from 'react'
import { useBoards } from './hooks/useBoards'
import { useTheme } from './hooks/useTheme'
import { Dashboard } from './components/Dashboard'
import { useAuth, SignIn } from './auth'

const Canvas = lazy(() => import('./components/Canvas').then(m => ({ default: m.Canvas })))

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { boards, createBoard, deleteBoard, renameBoard, saveBoard, exportBoard, importBoard } = useBoards()
  const [activeBoardId, setActiveBoardId] = useState<string | null>(null)
  const auth = useAuth()

  const activeBoard = activeBoardId !== null ? boards.find(b => b.id === activeBoardId) ?? null : null

  function handleCreate(name: string) {
    const board = createBoard(name)
    setActiveBoardId(board.id)
  }

  if (auth.status === 'loading') return null

  if (auth.status !== 'authorized') {
    return (
      <SignIn
        status={auth.status}
        deniedEmail={auth.deniedEmail}
        renderButton={auth.renderButton}
        signOut={auth.signOut}
      />
    )
  }

  return (
    <>
      {activeBoard === null ? (
        <>
          <button
            onClick={auth.signOut}
            title={`Signed in as ${auth.user?.email}`}
            style={{
              position: 'fixed',
              top: '12px',
              right: '44px',
              zIndex: 100,
              fontSize: '12px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
            }}
          >
            Sign out
          </button>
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
