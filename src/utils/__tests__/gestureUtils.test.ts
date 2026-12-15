import { describe, it, expect } from 'vitest'
import {
  getTwoPointerDistance,
  normalizeWheelDelta,
  evaluatePinchRatio,
} from '@/utils/gestureUtils'

describe('gestureUtils', () => {
  it('computes Euclidean distance between two active pointers', () => {
    const map = new Map([
      [1, { x: 0, y: 0 }],
      [2, { x: 3, y: 4 }],
    ])
    expect(getTwoPointerDistance(map)).toBe(5)
    expect(getTwoPointerDistance(new Map([[1, { x: 0, y: 0 }]]))).toBe(0)
  })

  it('normalizes wheel deltas across pixel, line, and page modes', () => {
    expect(normalizeWheelDelta(10, 0, 800)).toBe(10)
    expect(normalizeWheelDelta(2, 1, 800)).toBe(32)
    expect(normalizeWheelDelta(1, 2, 800)).toBe(800)
  })

  it('classifies pinch-out, pinch-in, and deadband ratios', () => {
    expect(evaluatePinchRatio(120, 100)).toBe('out')
    expect(evaluatePinchRatio(80, 100)).toBe('in')
    expect(evaluatePinchRatio(100, 100)).toBeNull()
    expect(evaluatePinchRatio(100, null)).toBeNull()
  })
})
