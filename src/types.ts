import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'

export interface Board {
  id: string
  name: string
  updatedAt: number
  elements: readonly ExcalidrawElement[]
  appState: Partial<AppState>
}
