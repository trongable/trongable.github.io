/**
 * Shared skatepark arena dimensions, ramp/pad specifications, and smooth kicker
 * deck evaluation helpers used by layout generation, 3D geometry builders, and physics.
 */

export const SKATEPARK_CENTER_X = 0
export const SKATEPARK_CENTER_Z = -2.3
export const SKATEPARK_ARENA_HALF_X = 15.6
export const SKATEPARK_ARENA_HALF_Z = 12.8
export const SKATEPARK_ARENA_MIN_Z = SKATEPARK_CENTER_Z - SKATEPARK_ARENA_HALF_Z
export const SKATEPARK_ARENA_MAX_Z = SKATEPARK_CENTER_Z + SKATEPARK_ARENA_HALF_Z

export interface RampSpec {
  id: string
  x: number
  z: number
  dirX: number
  dirZ: number
  length: number
  width: number
  height: number
  angle: number
  boostAccel: number
  targetSpeed: number
  isCardinalReturn?: boolean
}

export interface AcceleratorPadSpec {
  id: string
  x: number
  z: number
  dirX: number
  dirZ: number
  width: number
  length: number
  angle: number
  boostAccel: number
  targetSpeed: number
  isCenterCardinal?: boolean
  isBorderPad?: boolean
}

export interface SkateparkLayout {
  seed: number
  centerX: number
  centerZ: number
  ramps: RampSpec[]
  pads: AcceleratorPadSpec[]
}

/**
 * Evaluates a curved concave kicker ramp height at normalized position `u in [0, 1]`
 * (0 = flush low entry edge, 1 = raised launch lip).
 */
export function evaluateRampHeight(ramp: RampSpec, u: number): number {
  const clamped = Math.max(0, Math.min(1, u))
  return ramp.height * Math.pow(clamped, 1.75)
}

/**
 * Evaluates analytic dHeight / dAlong along the ramp direction for smooth 3D launch velocity.
 */
export function evaluateRampSlope(ramp: RampSpec, u: number): number {
  const clamped = Math.max(0.001, Math.min(1, u))
  return (1.75 * ramp.height * Math.pow(clamped, 0.75)) / Math.max(0.2, ramp.length)
}
