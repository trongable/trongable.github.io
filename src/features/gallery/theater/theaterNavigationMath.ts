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
