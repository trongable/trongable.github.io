import { describe, it, expect } from 'vitest'
import {
  MARBLE_SPECS,
  MARBLE_SPEC_RANGES,
  randomizeMarbleSpecs,
} from '../data/marblesData'
import { pickDistinctMarbleIndex } from '@/features/marbles/math/marbleGlitchMath'

describe('marblesData', () => {
  it('provides 46 range-generated marble specs with calibrated sRGB webp textures', () => {
    expect(MARBLE_SPECS).toHaveLength(46)
    const radii = new Set(MARBLE_SPECS.map((m) => m.radius))
    expect(radii.size).toBe(46)
    MARBLE_SPECS.forEach((m) => {
      expect(m.imageUrl).toMatch(/^\/images\/marbles\/marble-(0[1-9]|[1-3][0-9]|4[0-6])\.webp$/)
      expect(m.imageAspect).toBeGreaterThan(0)
      expect(m.radius).toBeGreaterThanOrEqual(MARBLE_SPEC_RANGES.radius.min - 0.005)
      expect(m.radius).toBeLessThanOrEqual(MARBLE_SPEC_RANGES.radius.max + 0.005)
      expect(m.spawnZ).toBeGreaterThanOrEqual(MARBLE_SPEC_RANGES.spawnZ.min)
      expect(m.spawnZ).toBeLessThanOrEqual(MARBLE_SPEC_RANGES.spawnZ.max)
      expect(m.forwardSpeed).toBeGreaterThanOrEqual(MARBLE_SPEC_RANGES.forwardSpeed.min)
      expect(m.forwardSpeed).toBeLessThanOrEqual(MARBLE_SPEC_RANGES.forwardSpeed.max)
      expect(m.restitution).toBeGreaterThanOrEqual(MARBLE_SPEC_RANGES.restitution.min)
      expect(m.restitution).toBeLessThanOrEqual(MARBLE_SPEC_RANGES.restitution.max)
    })
  })

  it('randomizes marble order, sizes, and initial arrangement while preserving all 46 unique images', () => {
    let seed = 42
    const deterministicRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const randomized = randomizeMarbleSpecs(MARBLE_SPECS, deterministicRng)
    expect(randomized).toHaveLength(46)

    const urls = new Set(randomized.map((m) => m.imageUrl))
    expect(urls.size).toBe(46)
    expect(new Set(randomized.map((m) => m.radius)).size).toBe(46)
    expect(randomized.map((m) => m.imageUrl)).not.toEqual(
      MARBLE_SPECS.map((m) => m.imageUrl)
    )

    // Radii stay within reasonable marble bounds and drop heights stay staggered
    randomized.forEach((m, idx) => {
      expect(m.radius).toBeGreaterThanOrEqual(MARBLE_SPEC_RANGES.radius.min - 0.005)
      expect(m.radius).toBeLessThanOrEqual(MARBLE_SPEC_RANGES.radius.max + 0.005)
      if (idx > 0) {
        expect(m.spawnY).toBeGreaterThan(randomized[idx - 1].spawnY)
      }
    })
  })

  it('picks a strictly distinct marble index when totalCount > 1', () => {
    expect(pickDistinctMarbleIndex(0, 1)).toBe(0)
    for (let current = 0; current < MARBLE_SPECS.length; current++) {
      const next = pickDistinctMarbleIndex(current, MARBLE_SPECS.length)
      expect(next).not.toBe(current)
      expect(next).toBeGreaterThanOrEqual(0)
      expect(next).toBeLessThan(MARBLE_SPECS.length)
    }
  })
})
