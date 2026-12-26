import type { GalleryItem } from '@/features/gallery/data/galleryData'

export type SwipeDirection = 'next' | 'prev'

export interface ExitingSlideState {
  item: GalleryItem
  direction: SwipeDirection
  startOffsetX: number
  toX: number
  key: number
}

export interface IncomingSlideState {
  key: number
  fromX: number
}

export const SWIPE_COMMIT_PX = 56
export const SWIPE_FLICK_MIN_PX = 24
export const SWIPE_FLICK_VELOCITY_PX_MS = 0.45
export const WHEEL_SWIPE_THRESHOLD_PX = 45
export const WHEEL_MOMENTUM_IDLE_MS = 180
export const SLIDE_DURATION_MS = 280
export const SNAP_BACK_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

export function resolveWrappedIndex(
  currentIndex: number,
  length: number,
  direction: SwipeDirection
): number {
  if (length <= 0) return -1
  if (direction === 'prev') {
    return currentIndex > 0 ? currentIndex - 1 : length - 1
  }
  return currentIndex >= 0 && currentIndex < length - 1 ? currentIndex + 1 : 0
}

export function resolveSwipeCommitDirection(dx: number, vx: number): SwipeDirection | null {
  if (dx <= -SWIPE_COMMIT_PX || (dx <= -SWIPE_FLICK_MIN_PX && vx <= -SWIPE_FLICK_VELOCITY_PX_MS)) {
    return 'next'
  }
  if (dx >= SWIPE_COMMIT_PX || (dx >= SWIPE_FLICK_MIN_PX && vx >= SWIPE_FLICK_VELOCITY_PX_MS)) {
    return 'prev'
  }
  return null
}

/**
 * Picks the peeking adjacent slide during an active horizontal theater drag.
 */
export function resolvePeekingItem(
  isDraggingSwipe: boolean,
  dragOffsetX: number,
  prevItem: GalleryItem | null,
  nextItem: GalleryItem | null
): GalleryItem | null {
  if (!isDraggingSwipe) return null
  if (dragOffsetX < 0) return nextItem
  if (dragOffsetX > 0) return prevItem
  return null
}

/**
 * Computes the horizontal pixel translation of the peeking slide during a swipe drag.
 */
export function computePeekingOffsetX(dragOffsetX: number, viewportWidth: number): number {
  return dragOffsetX < 0 ? viewportWidth + dragOffsetX : -viewportWidth + dragOffsetX
}

/**
 * Extracts YouTube playerState from serialized `infoDelivery` / `onStateChange` postMessages.
 */
export function parseYouTubePlayerState(rawData: unknown): number | undefined {
  if (typeof rawData !== 'string') return undefined
  try {
    const payload = JSON.parse(rawData) as {
      event?: string
      info?: { playerState?: number } | number
    }
    if (payload?.event === 'infoDelivery' && typeof payload.info === 'object' && payload.info) {
      return typeof payload.info.playerState === 'number' ? payload.info.playerState : undefined
    }
    if (payload?.event === 'onStateChange' && typeof payload.info === 'number') {
      return payload.info
    }
    return undefined
  } catch {
    return undefined
  }
}

/**
 * Computes responsive theater frame dimensions preserving media aspect ratio within 90vw × 80vh.
 */
export function getStageSizeStyle(item: GalleryItem) {
  const aspect = item.type === 'video' ? 16 / 9 : item.aspectRatio
  return {
    width: `min(90vw, ${(80 * aspect).toFixed(2)}vh)`,
    height: `min(80vh, ${(90 / aspect).toFixed(2)}vw)`,
  }
}
