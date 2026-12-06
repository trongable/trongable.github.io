import { describe, it, expect } from 'vitest'
import {
  DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH,
  FloorSurfaceSample,
  SphereFloorContact,
  computeEffectiveFloorAmplitude,
  evaluateFloorSurfaceAt,
  evaluateSphereFloorContact,
  resolveFloorLensSign,
} from '@/features/marbles/math/marbleFloorSurface'

describe('marbleFloorSurface', () => {
  it('couples floor amplitude linearly to gravity well strength and resolves lens signs', () => {
    expect(resolveFloorLensSign('concave')).toBe(-1)
    expect(resolveFloorLensSign('convex')).toBe(1)
    expect(resolveFloorLensSign('off')).toBe(0)
    expect(resolveFloorLensSign(undefined)).toBe(0)

    expect(computeEffectiveFloorAmplitude(0.55, 0)).toBe(0)
    expect(computeEffectiveFloorAmplitude(0.55, DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH)).toBeCloseTo(
      0.55,
      6
    )
    expect(
      computeEffectiveFloorAmplitude(0.55, DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH * 2)
    ).toBeCloseTo(1.1, 6)
  })

  it('evaluates concave dips, convex hills, and analytical normals cleanly', () => {
    const sample: FloorSurfaceSample = {
      y: 0,
      dhdx: 0,
      dhdz: 0,
      nx: 0,
      ny: 1,
      nz: 0,
      gaussian: 0,
    }

    // Concave dip at center
    evaluateFloorSurfaceAt(
      0,
      0,
      {
        floorY: -1.75,
        cursorWorldX: 0,
        cursorWorldZ: 0,
        floorLensAmp: -0.75,
        gravityWellRadius: 2.0,
      },
      sample
    )
    expect(sample.y).toBeCloseTo(-2.5, 6)
    expect(sample.nx).toBeCloseTo(0, 6)
    expect(sample.ny).toBeCloseTo(1, 6)
    expect(sample.nz).toBeCloseTo(0, 6)

    // Off-center (+X) in concave dip: normal tilts inward toward -X
    evaluateFloorSurfaceAt(
      1.2,
      0,
      {
        floorY: -1.75,
        cursorWorldX: 0,
        cursorWorldZ: 0,
        floorLensAmp: -0.75,
        gravityWellRadius: 2.0,
      },
      sample
    )
    expect(sample.y).toBeLessThan(-1.75)
    expect(sample.y).toBeGreaterThan(-2.5)
    expect(sample.nx).toBeLessThan(0)
    expect(Math.hypot(sample.nx, sample.ny, sample.nz)).toBeCloseTo(1, 6)

    // Off-center (+X) on convex hill: height above floorY and normal tilts outward toward +X
    evaluateFloorSurfaceAt(
      1.2,
      0,
      {
        floorY: -1.75,
        cursorWorldX: 0,
        cursorWorldZ: 0,
        floorLensAmp: 0.75,
        gravityWellRadius: 2.0,
      },
      sample
    )
    expect(sample.y).toBeGreaterThan(-1.75)
    expect(sample.nx).toBeGreaterThan(0)
    expect(Math.hypot(sample.nx, sample.ny, sample.nz)).toBeCloseTo(1, 6)
  })

  it('prevents slope clipping and peak overshoot in tangent sphere contact', () => {
    const contact: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }
    const surface: FloorSurfaceSample = {
      y: 0,
      dhdx: 0,
      dhdz: 0,
      nx: 0,
      ny: 1,
      nz: 0,
      gaussian: 0,
    }
    const cfg = {
      floorY: -1.75,
      cursorWorldX: 0,
      cursorWorldZ: 0,
      floorLensAmp: 1.2,
      gravityWellRadius: 1.2,
    }
    const radius = 0.35

    // On a steep convex slope, tangent contact height is >= center surface height + radius * ny
    evaluateFloorSurfaceAt(0.8, 0, cfg, surface)
    evaluateSphereFloorContact(0.8, 0, radius, cfg, contact)
    expect(contact.minY).toBeGreaterThanOrEqual(surface.y + radius * surface.ny - 1e-6)

    // Very close to a steep convex peak: does not dip below apex height + radius * ny
    evaluateSphereFloorContact(0.05, 0, radius, cfg, contact)
    expect(contact.minY).toBeGreaterThan(-1.75 + 1.1)
  })
})
