/**
 * Pure accelerometer and gyroscope deadzone, exponential smoothing, and shake
 * impulse math for `/marbles` mobile motion control.
 */

const DEG_TO_RAD = Math.PI / 180
const ORIENTATION_SMOOTHING = 0.25

/**
 * Subtracts a zero-centered deadzone from a tilt reading in degrees.
 */
export function applyTiltDeadzone(deg: number, deadzoneDeg: number): number {
  if (Math.abs(deg) <= deadzoneDeg) return 0
  return deg - Math.sign(deg) * deadzoneDeg
}

/**
 * Smooths lateral left/right gamma tilt (degrees) into horizontal X acceleration.
 */
export function computeTiltAccelX(gammaDeg: number, prevAccelX: number): number {
  const effectiveGamma = applyTiltDeadzone(gammaDeg, 8)
  const gammaRad = Math.max(-55, Math.min(55, effectiveGamma)) * DEG_TO_RAD
  const targetX = Math.sin(gammaRad) * 9.8
  const nextX = prevAccelX + (targetX - prevAccelX) * ORIENTATION_SMOOTHING
  return Math.abs(nextX) < 0.25 ? 0 : nextX
}

/**
 * Smooths forward/back beta tilt relative to the initial resting pitch `baseBetaDeg`.
 */
export function computeTiltAccelZ(
  betaDeg: number,
  baseBetaDeg: number,
  prevAccelZ: number
): number {
  const deltaBeta = applyTiltDeadzone(betaDeg - baseBetaDeg, 9)
  const betaRad = Math.max(-50, Math.min(50, deltaBeta)) * DEG_TO_RAD
  const targetZ = Math.sin(betaRad) * 9.8
  const nextZ = prevAccelZ + (targetZ - prevAccelZ) * ORIENTATION_SMOOTHING
  return Math.abs(nextZ) < 0.25 ? 0 : nextZ
}

/**
 * Clamps the initial resting phone pitch baseline `beta` into `[0, 60]` degrees.
 */
export function clampTiltBaseBeta(betaDeg: number): number {
  return Math.max(0, Math.min(60, betaDeg))
}

/**
 * Maps an acceleration magnitude (`m/s²`) above the shake threshold into a capped upward impulse.
 */
export function computeShakeImpulseY(accelMagnitude: number): number {
  if (accelMagnitude <= 18) return 0
  return Math.min(3.5, (accelMagnitude - 16) * 0.24)
}
