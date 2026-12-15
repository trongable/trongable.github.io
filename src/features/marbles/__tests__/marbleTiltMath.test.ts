import { describe, it, expect } from 'vitest'
import {
  applyTiltDeadzone,
  clampTiltBaseBeta,
  computeShakeImpulseY,
  computeTiltAccelX,
  computeTiltAccelZ,
} from '@/features/marbles/math/marbleTiltMath'

describe('marbleTiltMath', () => {
  it('zeros readings inside the deadzone and offsets readings beyond it cleanly', () => {
    expect(applyTiltDeadzone(0, 8)).toBe(0)
    expect(applyTiltDeadzone(8, 8)).toBe(0)
    expect(applyTiltDeadzone(-7.5, 8)).toBe(0)
    expect(applyTiltDeadzone(18, 8)).toBe(10)
    expect(applyTiltDeadzone(-18, 8)).toBe(-10)
  })

  it('smooths lateral gamma and pitch beta tilt with micro-jitter cutoff below 0.25 m/s^2', () => {
    expect(computeTiltAccelX(3, 0)).toBe(0)
    expect(computeTiltAccelX(35, 0)).toBeGreaterThan(0.8)

    expect(clampTiltBaseBeta(-10)).toBe(0)
    expect(clampTiltBaseBeta(85)).toBe(60)
    expect(clampTiltBaseBeta(40)).toBe(40)

    expect(computeTiltAccelZ(40, 40, 0)).toBe(0)
    expect(computeTiltAccelZ(70, 40, 0)).toBeGreaterThan(0.8)
  })

  it('triggers shake impulses only above 18 m/s^2 and caps them at 3.5', () => {
    expect(computeShakeImpulseY(8)).toBe(0)
    expect(computeShakeImpulseY(18)).toBe(0)
    expect(computeShakeImpulseY(20)).toBeCloseTo(0.96, 5)
    expect(computeShakeImpulseY(60)).toBe(3.5)
  })
})
