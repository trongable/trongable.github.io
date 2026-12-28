import { describe, it, expect } from 'vitest'
import {
  computeCameraHorizontalBasis,
  computeStudioLightPositions,
  type StudioLightPositions,
} from '@/features/angel/data/angelStudioMath'

describe('angelStudioMath lighting helpers', () => {
  it('computes camera-relative key and rim light positions without allocations', () => {
    const basis = { dirX: 0, dirZ: 1, rightX: 1, rightZ: 0 }
    computeCameraHorizontalBasis(0, 2, 0, 0, basis)
    expect(basis.dirX).toBeCloseTo(0)
    expect(basis.dirZ).toBeCloseTo(1)
    expect(basis.rightX).toBeCloseTo(1)
    expect(basis.rightZ).toBeCloseTo(0)

    const out: StudioLightPositions = {
      keyX: 0,
      keyY: 0,
      keyZ: 0,
      rimX: 0,
      rimY: 0,
      rimZ: 0,
    }
    computeStudioLightPositions(0, 0, true, basis, 0, 0, 0, out)
    expect(out.keyX).toBeCloseTo(0)
    expect(out.keyY).toBeCloseTo(0)
    expect(out.keyZ).toBeCloseTo(5.7)
    expect(out.rimZ).toBeLessThan(0)
    expect(out.rimY).toBeCloseTo(0.8)

    // Azimuth +90° moves key light to camera-right (+X)
    computeStudioLightPositions(90, 0, true, basis, 0, 0, 0, out)
    expect(out.keyX).toBeCloseTo(5.7)
    expect(out.keyZ).toBeCloseTo(0)
    expect(out.rimX).toBeLessThan(0)
  })

  it('keeps world-fixed light position independent of camera basis when followCamera is false', () => {
    const rotatedBasis = { dirX: 1, dirZ: 0, rightX: 0, rightZ: -1 }
    const out: StudioLightPositions = {
      keyX: 0,
      keyY: 0,
      keyZ: 0,
      rimX: 0,
      rimY: 0,
      rimZ: 0,
    }
    computeStudioLightPositions(90, 30, false, rotatedBasis, 1, 2, -1, out)
    expect(out.keyX).toBeGreaterThan(1)
    expect(out.keyY).toBeGreaterThan(2)
    expect(out.keyZ).toBeCloseTo(-1)
  })
})
