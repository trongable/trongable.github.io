import { describe, it, expect } from 'vitest'
import {
  resolveWrappedIndex,
  resolveSwipeCommitDirection,
  resolvePeekingItem,
  computePeekingOffsetX,
  parseYouTubePlayerState,
  SWIPE_COMMIT_PX,
  SWIPE_FLICK_MIN_PX,
  SWIPE_FLICK_VELOCITY_PX_MS,
} from '@/features/gallery/theater/theaterNavigationMath'
import type { GalleryItem } from '@/features/gallery/data/galleryCatalog'

const ITEM_A = { id: 'a' } as GalleryItem
const ITEM_B = { id: 'b' } as GalleryItem

describe('theaterNavigationMath', () => {
  it('wraps gallery carousel indices safely at start and end boundaries', () => {
    expect(resolveWrappedIndex(0, 0, 'next')).toBe(-1)
    expect(resolveWrappedIndex(0, 4, 'prev')).toBe(3)
    expect(resolveWrappedIndex(2, 4, 'prev')).toBe(1)
    expect(resolveWrappedIndex(3, 4, 'next')).toBe(0)
    expect(resolveWrappedIndex(1, 4, 'next')).toBe(2)
  })

  it('commits next/prev swipe by distance threshold or high-velocity flick', () => {
    expect(resolveSwipeCommitDirection(-SWIPE_COMMIT_PX, 0)).toBe('next')
    expect(resolveSwipeCommitDirection(SWIPE_COMMIT_PX, 0)).toBe('prev')
    expect(resolveSwipeCommitDirection(-SWIPE_FLICK_MIN_PX, -SWIPE_FLICK_VELOCITY_PX_MS)).toBe('next')
    expect(resolveSwipeCommitDirection(SWIPE_FLICK_MIN_PX, SWIPE_FLICK_VELOCITY_PX_MS)).toBe('prev')
    expect(resolveSwipeCommitDirection(10, 0.1)).toBeNull()
  })

  it('resolves peeking item and offset from drag direction and viewport width', () => {
    expect(resolvePeekingItem(false, -40, ITEM_A, ITEM_B)).toBeNull()
    expect(resolvePeekingItem(true, 0, ITEM_A, ITEM_B)).toBeNull()
    expect(resolvePeekingItem(true, -40, ITEM_A, ITEM_B)).toBe(ITEM_B)
    expect(resolvePeekingItem(true, 40, ITEM_A, ITEM_B)).toBe(ITEM_A)
    expect(computePeekingOffsetX(-40, 1000)).toBe(960)
    expect(computePeekingOffsetX(40, 1000)).toBe(-960)
  })

  it('parses YouTube infoDelivery and onStateChange playerState payloads safely', () => {
    expect(parseYouTubePlayerState(JSON.stringify({ event: 'infoDelivery', info: { playerState: 1 } }))).toBe(1)
    expect(parseYouTubePlayerState(JSON.stringify({ event: 'onStateChange', info: 2 }))).toBe(2)
    expect(parseYouTubePlayerState('not-json')).toBeUndefined()
    expect(parseYouTubePlayerState(123)).toBeUndefined()
  })
})
