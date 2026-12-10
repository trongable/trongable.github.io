import { describe, it, expect } from 'vitest'
import {
  resolveWrappedIndex,
  resolveSwipeCommitDirection,
  SWIPE_COMMIT_PX,
  SWIPE_FLICK_MIN_PX,
  SWIPE_FLICK_VELOCITY_PX_MS,
} from '@/features/gallery/theater/theaterNavigationMath'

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
})
