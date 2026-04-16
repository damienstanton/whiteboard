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
