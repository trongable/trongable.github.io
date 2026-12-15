import { describe, it, expect } from 'vitest'
import {
  buildStarFieldBuffers,
  computeStarColors,
  stepStarColorLerp,
} from '@/features/scene/particleFieldMath'

describe('particleFieldMath', () => {
  const count = 10
  const particleMeta = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    particleMeta[i * 3] = 0.85
    particleMeta[i * 3 + 1] = 0.25
    particleMeta[i * 3 + 2] = 0.0
  }

  it('computes Teal (#83d4d4) star colors with dominant green and blue channels over red', () => {
    const colors = computeStarColors(count, '#83d4d4', particleMeta)
    expect(colors.length).toBe(count * 3)
    for (let i = 0; i < count; i++) {
      const r = colors[i * 3]
      const g = colors[i * 3 + 1]
      const b = colors[i * 3 + 2]
      expect(g).toBeGreaterThan(r)
      expect(b).toBeGreaterThan(r)
      expect(g).toBeCloseTo(b, 5)
    }
  })

  it('computes Purple (#d4adf0) star colors with dominant blue and red channels over green', () => {
    const colors = computeStarColors(count, '#d4adf0', particleMeta)
    for (let i = 0; i < count; i++) {
      const r = colors[i * 3]
      const g = colors[i * 3 + 1]
      const b = colors[i * 3 + 2]
      expect(b).toBeGreaterThan(g)
      expect(r).toBeGreaterThan(g)
    }
  })

  it('computes Volt Yellow (#e2f872) star colors with high green and red channels over blue', () => {
    const colors = computeStarColors(count, '#e2f872', particleMeta)
    for (let i = 0; i < count; i++) {
      const r = colors[i * 3]
      const g = colors[i * 3 + 1]
      const b = colors[i * 3 + 2]
      expect(g).toBeGreaterThan(b)
      expect(r).toBeGreaterThan(b)
    }
  })

  it('builds spherical star positions within [13, 30] radius and metadata bounds', () => {
    const [positions, meta] = buildStarFieldBuffers(25)
    expect(positions).toHaveLength(75)
    expect(meta).toHaveLength(75)
    for (let i = 0; i < 25; i++) {
      const r = Math.hypot(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2])
      expect(r).toBeGreaterThanOrEqual(12.999)
      expect(r).toBeLessThanOrEqual(30.001)
      expect(meta[i * 3]).toBeGreaterThanOrEqual(0.7)
      expect(meta[i * 3]).toBeLessThanOrEqual(1.0)
    }
  })

  it('lerps star colors in-place and snaps within convergence threshold', () => {
    const current = new Float32Array([0, 0, 0])
    const target = new Float32Array([1, 0.001, 0])
    const changed = stepStarColorLerp(current, target, 1, 0.5)
    expect(changed).toBe(true)
    expect(current[0]).toBeCloseTo(0.5, 5)
    expect(current[1]).toBeCloseTo(0.001, 5)
    expect(current[2]).toBe(0)

    const settledTarget = new Float32Array(current)
    expect(stepStarColorLerp(current, settledTarget, 1, 0.5)).toBe(false)
  })
})
