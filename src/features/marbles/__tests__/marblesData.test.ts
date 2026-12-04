import { describe, it, expect } from 'vitest'
import {
  MARBLE_SPECS,
  randomizeMarbleSpecs,
} from '../data/marblesData'

describe('marblesData', () => {
  it('provides 14 varied-size marble specs with calibrated sRGB webp textures', () => {
    expect(MARBLE_SPECS).toHaveLength(14)
    const radii = new Set(MARBLE_SPECS.map((m) => m.radius))
    expect(radii.size).toBe(14)
    MARBLE_SPECS.forEach((m) => {
      expect(m.imageUrl).toMatch(/^\/images\/about\/marble-(0[1-9]|1[0-4])\.webp$/)
    })
  })

  it('randomizes marble order, sizes, and initial arrangement while preserving all 14 unique images', () => {
    let seed = 42
    const deterministicRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const randomized = randomizeMarbleSpecs(MARBLE_SPECS, deterministicRng)
    expect(randomized).toHaveLength(14)

    const urls = new Set(randomized.map((m) => m.imageUrl))
    expect(urls.size).toBe(14)
    expect(randomized.map((m) => m.imageUrl)).not.toEqual(
      MARBLE_SPECS.map((m) => m.imageUrl)
    )

    // Radii stay within reasonable marble bounds and drop heights stay staggered
    randomized.forEach((m, idx) => {
      expect(m.radius).toBeGreaterThanOrEqual(0.18)
      expect(m.radius).toBeLessThanOrEqual(0.42)
      if (idx > 0) {
        expect(m.spawnY).toBeGreaterThan(randomized[idx - 1].spawnY)
      }
    })
  })
})
