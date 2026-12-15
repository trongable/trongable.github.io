import { describe, it, expect } from 'vitest'
import {
  HOME_ZOOM_MIN,
  HOME_ZOOM_MAX,
  clampHomeZoom,
  computeSpinAngleDelta,
  computeTrackballMinDim,
  computeWheelZoomScale,
  clampInertialWheelVelocity,
} from '@/pages/home/homeInteractionMath'

describe('homeInteractionMath', () => {
  it('clamps zoom scale within [HOME_ZOOM_MIN, HOME_ZOOM_MAX]', () => {
    expect(clampHomeZoom(0.1)).toBe(HOME_ZOOM_MIN)
    expect(clampHomeZoom(5.0)).toBe(HOME_ZOOM_MAX)
    expect(clampHomeZoom(1.25)).toBe(1.25)
  })

  it('computes trackball min dimension, spin angle delta, and wheel zoom scaling', () => {
    expect(computeTrackballMinDim(200, 500)).toBe(320)
    expect(computeTrackballMinDim(1000, 800)).toBe(800)
    expect(computeSpinAngleDelta(160, 320)).toBeCloseTo(Math.PI * 0.7, 5)
    expect(computeWheelZoomScale(1.0, -250)).toBeLessThanOrEqual(HOME_ZOOM_MAX)
    expect(computeWheelZoomScale(1.0, 250)).toBeGreaterThanOrEqual(HOME_ZOOM_MIN)
  })

  it('clamps inertial wheel velocity across dt floor and [-6, 6] bounds', () => {
    expect(clampInertialWheelVelocity(0.032, 0.001)).toBeCloseTo(0.7, 5)
    expect(clampInertialWheelVelocity(5, 0.05)).toBe(6)
    expect(clampInertialWheelVelocity(-5, 0.2)).toBe(-6)
  })
})
