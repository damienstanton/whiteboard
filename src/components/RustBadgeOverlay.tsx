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
          aria-label="Valid Rust syntax"
          role="img"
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
