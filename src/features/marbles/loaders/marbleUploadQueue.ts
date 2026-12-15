import * as THREE from 'three'

export const MARBLE_GPU_UPLOAD_BUDGET_MS = 2.5

export interface MarbleUploadQueueItem {
  priority: number
  texture: THREE.Texture
  onCommitted: () => void
  onCancel?: () => void
}

/**
 * Explicitly frees WebGL texture storage and closes any underlying `ImageBitmap`.
 */
export function disposeMarbleTexture(tex: THREE.Texture | null | undefined): void {
  if (!tex) return
  const img = tex.image as { close?: () => void } | undefined
  tex.dispose()
  if (img && typeof img.close === 'function') {
    img.close()
  }
}

/**
 * Priority queue drained inside `useFrame` with a per-frame GPU upload time budget
 * so batches of 46 decoded marble textures never stall a single animation frame.
 */
export class MarbleTextureUploadQueue {
  // Maintained sorted in descending `priority` order so `.pop()` yields lowest priority in O(1).
  private readonly items: MarbleUploadQueueItem[] = []

  get size(): number {
    return this.items.length
  }

  enqueue(item: MarbleUploadQueueItem): void {
    let insertAt = this.items.length
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].priority < item.priority) {
        insertAt = i
        break
      }
    }
    this.items.splice(insertAt, 0, item)
  }

  remove(item: MarbleUploadQueueItem): void {
    const idx = this.items.indexOf(item)
    if (idx >= 0) {
      this.items.splice(idx, 1)
    }
  }

  drain(
    gl: { initTexture?: (texture: THREE.Texture) => void } | null | undefined,
    budgetMs: number = MARBLE_GPU_UPLOAD_BUDGET_MS
  ): number {
    if (this.items.length === 0) return 0
    const start = typeof performance !== 'undefined' ? performance.now() : 0
    let uploaded = 0

    while (this.items.length > 0) {
      const item = this.items.pop()
      if (!item) break
      gl?.initTexture?.(item.texture)
      item.onCommitted()
      uploaded++

      if (uploaded > 0 && typeof performance !== 'undefined' && performance.now() - start >= budgetMs) {
        break
      }
    }

    return uploaded
  }

  clear(): void {
    while (this.items.length > 0) {
      const item = this.items.pop()
      if (item) {
        item.onCancel?.()
        disposeMarbleTexture(item.texture)
      }
    }
  }
}
