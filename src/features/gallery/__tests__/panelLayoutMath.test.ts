import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  computePanelDimensions,
  computePanelSphereAnchor,
  computeWallSlotTransform,
  computeFullScreenPanelScale,
  computeTitleFlightLayout,
} from '@/features/gallery/chamber/panelLayoutMath'
import { GALLERY_DATA } from '@/features/gallery/data/galleryData'

describe('panelLayoutMath', () => {
  it('computes fixed 16:9 dimensions for videos and aspect-normalized dimensions for photos', () => {
    expect(computePanelDimensions('video', 16 / 9)).toEqual({
      panelWidth: 1.6,
      panelHeight: 0.9,
    })

    const landscape = computePanelDimensions('photo', 4 / 3)
    expect(landscape.panelHeight).toBe(1.08)
    expect(landscape.panelWidth).toBe(1.44)

    const portrait = computePanelDimensions('photo', 3 / 4)
    expect(portrait.panelHeight).toBe(1.2)
    expect(portrait.panelWidth).toBe(0.9)
  })

  it('computes spherical anchor position facing origin and horizontal curve radius', () => {
    const sample = GALLERY_DATA[0]
    const anchor = computePanelSphereAnchor(sample, 240, 5.5, 1.0)
    expect(anchor.initialPosition.length()).toBeCloseTo(5.5, 4)
    expect(anchor.Rh).toBeGreaterThan(0)
    expect(anchor.Rh).toBeLessThanOrEqual(5.5)

    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(anchor.initialQuaternion)
    const toOrigin = anchor.initialPosition.clone().negate().normalize()
    expect(forward.dot(toOrigin)).toBeCloseTo(1, 4)
  })

  it('falls back to initial anchor and unit UV scale when wallSlot is absent', () => {
    const pos = new THREE.Vector3(0, 0, 5.5)
    const quat = new THREE.Quaternion()
    const result = computeWallSlotTransform(undefined, 5.8, pos, quat, 1.6, 0.9)
    expect(result.wallPosition).toBe(pos)
    expect(result.wallQuaternion).toBe(quat)
    expect(result.coverUvScale).toEqual({ x: 1, y: 1 })
  })

  it('computes object-cover UV crop scale for a wall slot', () => {
    const pos = new THREE.Vector3(0, 0, 5.5)
    const quat = new THREE.Quaternion()
    const wall = computeWallSlotTransform(
      {
        itemIndex: 0,
        row: 0,
        col: 0,
        azimuthDeg: 0,
        elevationDeg: 0,
        cellHalfAzimDeg: 10,
        cellHalfElevDeg: 10,
        isOverflow: false,
      },
      5.8,
      pos,
      quat,
      1.6,
      0.9
    )
    expect(wall.wallPosition.length()).toBeCloseTo(5.8, 4)
    expect(wall.coverUvScale.y).toBe(1.0)
    expect(wall.coverUvScale.x).toBeLessThan(1.0)
  })

  it('computes fullscreen panel scale and title flight layout in place', () => {
    const scale = computeFullScreenPanelScale(46, 16 / 9, 1.6, 0.9)
    expect(scale).toBeCloseTo(1.6224, 3)

    const out = { localTargetY: 0, localTargetScale: 1 }
    computeTitleFlightLayout(46, 16 / 9, 1.6, 0.9, 1280, 800, out)
    expect(out.localTargetY).toBeLessThan(0)
    expect(out.localTargetScale).toBeGreaterThan(0)
  })
})
