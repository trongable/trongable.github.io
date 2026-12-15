import { describe, it, expect } from 'vitest'
import {
  buildSortedPovIndices,
  stepSortedPovIndex,
  nextSkateparkSeed,
} from '@/pages/marbles/marblesPageMath'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'

function stubSpec(id: string): MarbleSpec {
  return { id } as MarbleSpec
}

describe('marblesPageMath', () => {
  it('sorts POV indices numerically by marble id', () => {
    const specs = [stubSpec('m-10'), stubSpec('m-2'), stubSpec('m-1')]
    expect(buildSortedPovIndices(specs)).toEqual([2, 1, 0])
  })

  it('steps forward and backward through sorted POV indices with wraparound', () => {
    const sorted = [2, 1, 0]
    expect(stepSortedPovIndex([], 0, 1)).toBeNull()
    expect(stepSortedPovIndex(sorted, null, 1)).toBe(1)
    expect(stepSortedPovIndex(sorted, 2, -1)).toBe(0)
    expect(stepSortedPovIndex(sorted, 0, 1)).toBe(2)
    expect(stepSortedPovIndex(sorted, 99, 1)).toBe(1)
  })

  it('advances skatepark PRNG seed deterministically and avoids zero', () => {
    const s1 = nextSkateparkSeed(1337)
    const s2 = nextSkateparkSeed(s1)
    expect(s1).toBeGreaterThan(0)
    expect(s2).toBeGreaterThan(0)
    expect(s2).not.toBe(s1)
  })
})
