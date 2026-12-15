import { describe, it, expect } from 'vitest'
import {
  computeSphericalCameraPosition,
  writeSphericalCameraPosition,
} from '@/features/scene/cameraMath'

describe('cameraMath', () => {
  it('computes spherical camera positions along cardinal and elevated axes', () => {
    const [fx, fy, fz] = computeSphericalCameraPosition(0, 0, 6)
    expect(fx).toBeCloseTo(0, 5)
    expect(fy).toBeCloseTo(0, 5)
    expect(fz).toBeCloseTo(6, 5)

    const [rx, ry, rz] = computeSphericalCameraPosition(90, 0, 5)
    expect(rx).toBeCloseTo(5, 5)
    expect(ry).toBeCloseTo(0, 5)
    expect(rz).toBeCloseTo(0, 5)

    const [tx, ty, tz] = computeSphericalCameraPosition(0, 90, 4)
    expect(tx).toBeCloseTo(0, 5)
    expect(ty).toBeCloseTo(4, 5)
    expect(tz).toBeCloseTo(0, 5)
  })

  it('writes spherical positions in-place into a pre-allocated target', () => {
    const target = {
      x: 0,
      y: 0,
      z: 0,
      set(x: number, y: number, z: number) {
        this.x = x
        this.y = y
        this.z = z
      },
    }
    const returned = writeSphericalCameraPosition(90, 0, 5, target)
    expect(returned).toBe(target)
    expect(target.x).toBeCloseTo(5, 5)
    expect(target.y).toBeCloseTo(0, 5)
    expect(target.z).toBeCloseTo(0, 5)
  })
})
