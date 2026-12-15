import { describe, it, expect, vi, afterEach } from 'vitest'
import * as THREE from 'three'
import {
  MAX_CONCURRENT_MARBLE_DECODES,
  computeBitmapResizeOptions,
  loadMarbleTexture,
} from '@/features/marbles/loaders/marbleTextureLoader'
import {
  MarbleTextureUploadQueue,
  disposeMarbleTexture,
} from '@/features/marbles/loaders/marbleUploadQueue'

describe('marbleTextureLoader', () => {
  const originalFetch = globalThis.fetch
  const originalCreateImageBitmap = (globalThis as { createImageBitmap?: unknown }).createImageBitmap

  afterEach(() => {
    globalThis.fetch = originalFetch
    if (originalCreateImageBitmap === undefined) {
      delete (globalThis as { createImageBitmap?: unknown }).createImageBitmap
    } else {
      ;(globalThis as { createImageBitmap?: unknown }).createImageBitmap = originalCreateImageBitmap
    }
    vi.restoreAllMocks()
  })

  it('computes proportional resize options for portrait, landscape, and small textures', () => {
    expect(computeBitmapResizeOptions(null, 768, 1024, 0.75)).toEqual({})
    expect(computeBitmapResizeOptions(512, 275, 314, 275 / 314)).toEqual({})
    expect(computeBitmapResizeOptions(512, 768, 1024, 0.75)).toEqual({
      resizeWidth: 384,
      resizeHeight: 512,
      resizeQuality: 'high',
    })
    expect(computeBitmapResizeOptions(512, 768, 432, 768 / 432)).toEqual({
      resizeWidth: 512,
      resizeHeight: 288,
      resizeQuality: 'high',
    })
  })

  it('limits concurrent fetches to MAX_CONCURRENT_MARBLE_DECODES and schedules lowest priority first', async () => {
    const startedUrls: string[] = []
    const resolvers: Array<() => void> = []

    globalThis.fetch = vi.fn(
      (input: RequestInfo | URL) =>
        new Promise<Response>((resolve) => {
          startedUrls.push(String(input))
          resolvers.push(() =>
            resolve({
              ok: true,
              blob: async () => new Blob([]),
            } as Response)
          )
        })
    ) as typeof fetch

    const mockBitmaps: Array<{ close: ReturnType<typeof vi.fn> }> = []
    ;(globalThis as { createImageBitmap?: unknown }).createImageBitmap = vi.fn(async () => {
      const bm = { close: vi.fn() }
      mockBitmaps.push(bm)
      return bm as unknown as ImageBitmap
    })

    const onLoaded = vi.fn()
    const total = MAX_CONCURRENT_MARBLE_DECODES + 4
    const cancels: Array<() => void> = []

    // Enqueue high priority indices later to verify scheduler picks lowest numeric priority first
    for (let i = total - 1; i >= 0; i--) {
      cancels.push(
        loadMarbleTexture(`/images/marbles/marble-${i}.webp`, {
          maxAnisotropy: 4,
          configureTexture: vi.fn(),
          priority: i,
          maxDimension: 512,
          imageWidth: 768,
          imageHeight: 1024,
          onLoaded,
        })
      )
    }

    // Wait a microtask for initial pump
    await Promise.resolve()
    expect(startedUrls.length).toBeLessThanOrEqual(MAX_CONCURRENT_MARBLE_DECODES)

    // Drain remaining resolvers cleanly
    while (resolvers.length > 0) {
      const batch = resolvers.splice(0, resolvers.length)
      batch.forEach((fn) => fn())
      await new Promise((r) => setTimeout(r, 0))
    }

    expect(onLoaded).toHaveBeenCalledTimes(total)
    expect(onLoaded.mock.calls[0][1]).toBe(true)
    const firstTex = onLoaded.mock.calls[0][0] as THREE.Texture
    expect(firstTex.flipY).toBe(false)

    // Highest queued items after initial concurrent batch should start from lowest priority (0 before 1,2,3)
    const deferredOrder = startedUrls.slice(MAX_CONCURRENT_MARBLE_DECODES)
    expect(deferredOrder).toEqual([
      '/images/marbles/marble-0.webp',
      '/images/marbles/marble-1.webp',
      '/images/marbles/marble-2.webp',
      '/images/marbles/marble-3.webp',
    ])

    cancels.forEach((cancel) => cancel())
    onLoaded.mock.calls.forEach(([tex]) => disposeMarbleTexture(tex as THREE.Texture))
    mockBitmaps.forEach((bm) => expect(bm.close).toHaveBeenCalledTimes(1))
  })

  it('drains MarbleTextureUploadQueue in ascending priority order within frame budget and cleans up on clear', () => {
    const queue = new MarbleTextureUploadQueue()
    const committed: number[] = []
    const textures = [3, 0, 2, 1].map((priority) => {
      const bm = { close: vi.fn() }
      const tex = new THREE.Texture(bm as unknown as HTMLImageElement)
      const disposeSpy = vi.spyOn(tex, 'dispose')
      queue.enqueue({
        priority,
        texture: tex,
        onCommitted: () => committed.push(priority),
      })
      return { tex, bm, disposeSpy }
    })

    let fakeNow = 100
    vi.spyOn(performance, 'now').mockImplementation(() => fakeNow)
    const initTexture = vi.fn(() => {
      fakeNow += 1.6 // 2 uploads = 3.2ms >= 2.5ms budget
    })

    // Frame 1: processes 2 items (3.2ms >= 2.5ms budget): priorities 0 and 1
    const count1 = queue.drain({ initTexture }, 2.5)
    expect(count1).toBe(2)
    expect(committed).toEqual([0, 1])
    expect(initTexture).toHaveBeenCalledTimes(2)
    expect(queue.size).toBe(2)

    // Frame 2: budget allows priority 2, then clear() disposes remaining priority 3
    fakeNow = 200
    const count2 = queue.drain({ initTexture }, 1.0)
    expect(count2).toBe(1)
    expect(committed).toEqual([0, 1, 2])
    expect(queue.size).toBe(1)

    queue.clear()
    expect(queue.size).toBe(0)
    expect(textures[0].disposeSpy).toHaveBeenCalledTimes(1)
    expect(textures[0].bm.close).toHaveBeenCalledTimes(1)
  })

  it('falls back to THREE.TextureLoader when createImageBitmap is unavailable', () => {
    delete (globalThis as { createImageBitmap?: unknown }).createImageBitmap
    const mockTex = new THREE.Texture() as THREE.Texture<HTMLImageElement>
    const loadSpy = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (
      _url: string,
      onLoad?: (tex: THREE.Texture<HTMLImageElement>) => void
    ) {
      onLoad?.(mockTex)
      return mockTex
    })

    const configureTexture = vi.fn()
    const onLoaded = vi.fn()
    loadMarbleTexture('/images/marbles/marble-01.webp', {
      maxAnisotropy: 4,
      configureTexture,
      onLoaded,
    })

    expect(loadSpy).toHaveBeenCalledTimes(1)
    expect(configureTexture).toHaveBeenCalledWith(mockTex, 4)
    expect(onLoaded).toHaveBeenCalledWith(mockTex, false)
  })
})
