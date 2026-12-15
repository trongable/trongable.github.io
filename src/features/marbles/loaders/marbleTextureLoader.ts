import * as THREE from 'three'
import { disposeMarbleTexture } from '@/features/marbles/loaders/marbleUploadQueue'

export const MARBLE_TEXTURE_MAX_DIM = 512
export const MAX_CONCURRENT_MARBLE_DECODES = 6

export interface MarbleTextureConfigurator {
  (tex: THREE.Texture, maxAnisotropy: number): void
}

export interface MarbleTextureLoadOptions {
  maxAnisotropy: number
  configureTexture: MarbleTextureConfigurator
  priority?: number
  maxDimension?: number | null
  imageWidth?: number
  imageHeight?: number
  imageAspect?: number
  onLoaded: (tex: THREE.Texture, usedFastPath: boolean) => void
}

interface PendingDecodeTask {
  priority: number
  cancelled: boolean
  run: () => Promise<void>
}

interface BitmapResizeOptions {
  resizeWidth?: number
  resizeHeight?: number
  resizeQuality?: 'high'
}

const pendingDecodeTasks: PendingDecodeTask[] = []
let activeDecodeCount = 0

function pumpDecodeQueue(): void {
  while (activeDecodeCount < MAX_CONCURRENT_MARBLE_DECODES && pendingDecodeTasks.length > 0) {
    // Pick highest priority (lowest numeric priority value)
    let bestIdx = 0
    for (let i = 1; i < pendingDecodeTasks.length; i++) {
      if (pendingDecodeTasks[i].priority < pendingDecodeTasks[bestIdx].priority) {
        bestIdx = i
      }
    }
    const [task] = pendingDecodeTasks.splice(bestIdx, 1)
    if (!task || task.cancelled) continue

    activeDecodeCount++
    task
      .run()
      .catch(() => {
        // Ignore network/decode/abort errors
      })
      .finally(() => {
        activeDecodeCount = Math.max(0, activeDecodeCount - 1)
        pumpDecodeQueue()
      })
  }
}

/**
 * Computes proportional `createImageBitmap` resize dimensions without distorting
 * portrait, landscape, or square photos, skipping images already within `maxDimension`.
 */
export function computeBitmapResizeOptions(
  maxDimension: number | null | undefined,
  imageWidth?: number,
  imageHeight?: number,
  imageAspect?: number
): BitmapResizeOptions {
  if (!maxDimension || maxDimension <= 0) return {}

  if (imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0) {
    if (Math.max(imageWidth, imageHeight) <= maxDimension) {
      return {}
    }
    const aspect = imageWidth / imageHeight
    if (imageWidth >= imageHeight) {
      return {
        resizeWidth: maxDimension,
        resizeHeight: Math.max(1, Math.round(maxDimension / aspect)),
        resizeQuality: 'high',
      }
    }
    return {
      resizeHeight: maxDimension,
      resizeWidth: Math.max(1, Math.round(maxDimension * aspect)),
      resizeQuality: 'high',
    }
  }

  if (imageAspect && imageAspect > 0) {
    if (imageAspect >= 1) {
      return {
        resizeWidth: maxDimension,
        resizeHeight: Math.max(1, Math.round(maxDimension / imageAspect)),
        resizeQuality: 'high',
      }
    }
    return {
      resizeHeight: maxDimension,
      resizeWidth: Math.max(1, Math.round(maxDimension * imageAspect)),
      resizeQuality: 'high',
    }
  }

  return { resizeWidth: maxDimension, resizeQuality: 'high' }
}

async function decodeMarbleBitmap(
  blob: Blob,
  resizeOpts: BitmapResizeOptions
): Promise<{ bitmap: ImageBitmap; flippedInBitmap: boolean }> {
  const fullOpts: ImageBitmapOptions = {
    ...resizeOpts,
    imageOrientation: 'flipY',
    colorSpaceConversion: 'none',
  }
  try {
    const bitmap = await createImageBitmap(blob, fullOpts)
    return { bitmap, flippedInBitmap: true }
  } catch {
    const bitmap = await createImageBitmap(blob)
    return { bitmap, flippedInBitmap: false }
  }
}

/**
 * Loads a marble texture via off-thread `fetch` + `createImageBitmap` when supported
 * (bounded concurrency, priority-ordered, zero CPU `UNPACK_FLIP_Y_WEBGL`), falling back
 * to `THREE.TextureLoader` in older browsers or jsdom unit test environments.
 */
export function loadMarbleTexture(
  url: string,
  options: MarbleTextureLoadOptions
): () => void {
  const {
    maxAnisotropy,
    configureTexture,
    priority = 0,
    maxDimension,
    imageWidth,
    imageHeight,
    imageAspect,
    onLoaded,
  } = options

  const canUseBitmapPath =
    typeof createImageBitmap === 'function' && typeof fetch === 'function'

  if (!canUseBitmapPath) {
    let active = true
    if (typeof Image !== 'undefined') {
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin('anonymous')
      loader.load(
        url,
        (loadedTex) => {
          if (!active) {
            disposeMarbleTexture(loadedTex)
            return
          }
          configureTexture(loadedTex, maxAnisotropy)
          onLoaded(loadedTex, false)
        },
        undefined,
        () => {}
      )
    }
    return () => {
      active = false
    }
  }

  const controller = typeof AbortController === 'function' ? new AbortController() : null
  const resizeOpts = computeBitmapResizeOptions(maxDimension, imageWidth, imageHeight, imageAspect)

  const task: PendingDecodeTask = {
    priority,
    cancelled: false,
    run: async () => {
      if (task.cancelled) return
      const resp = await fetch(url, controller ? { signal: controller.signal } : undefined)
      if (!resp.ok) {
        throw new Error(`Failed to fetch marble texture: ${url} (${resp.status})`)
      }
      const blob = await resp.blob()
      if (task.cancelled) return

      const { bitmap, flippedInBitmap } = await decodeMarbleBitmap(blob, resizeOpts)
      if (task.cancelled) {
        bitmap.close?.()
        return
      }

      const tex = new THREE.Texture(bitmap as unknown as HTMLImageElement)
      configureTexture(tex, maxAnisotropy)
      tex.flipY = !flippedInBitmap
      tex.needsUpdate = true
      onLoaded(tex, true)
    },
  }

  pendingDecodeTasks.push(task)
  pumpDecodeQueue()

  return () => {
    task.cancelled = true
    const idx = pendingDecodeTasks.indexOf(task)
    if (idx >= 0) {
      pendingDecodeTasks.splice(idx, 1)
    }
    controller?.abort()
  }
}
