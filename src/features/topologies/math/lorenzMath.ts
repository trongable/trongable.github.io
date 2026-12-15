import * as THREE from 'three'

const SIGMA = 10
const BETA = 8 / 3

/**
 * Integrates one Euler step of the Lorenz strange attractor ODEs.
 * Mutates `target` in-place when provided to avoid per-frame allocations.
 */
export function stepLorenz(
  pos: THREE.Vector3,
  dt: number,
  rho: number,
  target?: THREE.Vector3
): THREE.Vector3 {
  const dx = SIGMA * (pos.y - pos.x)
  const dy = pos.x * (rho - pos.z) - pos.y
  const dz = pos.x * pos.y - BETA * pos.z

  const x = pos.x + dx * dt
  const y = pos.y + dy * dt
  const z = pos.z + dz * dt

  if (target) {
    return target.set(x, y, z)
  }
  return new THREE.Vector3(x, y, z)
}

/**
 * Advances one Lorenz particle state and shifts its pre-allocated trail buffer in-place.
 */
export function advanceLorenzTrail(
  statePos: THREE.Vector3,
  trailBuffer: Float32Array,
  trailLength: number,
  dt: number,
  rho: number,
  scale: number,
  outScaled: { x: number; y: number; z: number }
): void {
  stepLorenz(statePos, dt, rho, statePos)
  const scaledX = statePos.x * scale
  const scaledY = statePos.y * scale
  const scaledZ = (statePos.z - 25) * scale

  outScaled.x = scaledX
  outScaled.y = scaledY
  outScaled.z = scaledZ

  trailBuffer.copyWithin(3, 0, (trailLength - 1) * 3)
  trailBuffer[0] = scaledX
  trailBuffer[1] = scaledY
  trailBuffer[2] = scaledZ
}
