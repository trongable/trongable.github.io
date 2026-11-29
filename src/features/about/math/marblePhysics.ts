import type { AboutMarbleSpec } from '@/features/about/data/aboutData'

export const ABOUT_FLOOR_Y = -1.75
export const MARBLE_GRAVITY = -9.8
export const MARBLE_FRONT_STOP_Z = 2.28
export const MARBLE_BACK_STOP_Z = -6.5
export const MARBLE_PILE_START_Z = 1.15
export const MARBLE_LANE_HALF_WIDTH = 2.6
export const MARBLE_PILE_HALF_WIDTH = 1.45

export interface MarbleBodyState {
  id: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  radius: number
  restitution: number
  forwardSpeed: number
  lateralDrift: number
  rotX: number
  rotY: number
  rotZ: number
}

export interface MarblePhysicsOptions {
  floorY?: number
  laneHalfWidth?: number
  gravity?: number
  restitutionScale?: number
  pileStopZ?: number
  tiltAccelX?: number
  tiltAccelZ?: number
  shakeImpulseY?: number
}

/**
 * Creates pre-allocated mutable physics state records for the unique set of marbles.
 * Each marble drops once; no additional marbles are spawned afterward.
 */
export function createMarbleStates(
  specs: AboutMarbleSpec[],
  laneHalfWidth: number = MARBLE_LANE_HALF_WIDTH
): MarbleBodyState[] {
  const laneScale = Math.min(1, Math.max(0.45, laneHalfWidth / MARBLE_LANE_HALF_WIDTH))
  return specs.map((spec) => ({
    id: spec.id,
    x: spec.spawnX * laneScale,
    y: spec.spawnY,
    z: spec.spawnZ,
    vx: spec.lateralDrift * 0.45,
    vy: 0,
    vz: spec.forwardSpeed,
    radius: spec.radius,
    restitution: spec.restitution,
    forwardSpeed: spec.forwardSpeed,
    lateralDrift: spec.lateralDrift,
    rotX: 0,
    rotY: spec.swirlPhase,
    rotZ: 0,
  }))
}

/**
 * Applies a tap/click knock-back impulse away from the camera and slightly upward,
 * allowing multi-pass collision resolution to knock adjacent marbles in the pile.
 */
export function knockMarble(
  bodies: MarbleBodyState[],
  index: number,
  hitPoint?: { x: number; y: number; z: number }
): void {
  const b = bodies[index]
  if (!b) return

  b.vz = Math.min(b.vz - 2.8, -2.5)
  b.vy = Math.max(b.vy, 1.85)

  if (hitPoint && Math.abs(b.x - hitPoint.x) > 0.015) {
    const dirX = Math.sign(b.x - hitPoint.x)
    b.vx += dirX * 1.15
  } else {
    b.vx += (index % 2 === 0 ? 1 : -1) * 0.65
  }
}

/**
 * Steps all marble bodies in place (zero heap allocations):
 * drops each unique marble once under gravity, bounces on `floorY`, rolls along `+Z`,
 * funnels gently into the foreground pile zone, applies optional phone accelerometer/gyro
 * tilt & shake forces, resolves 3-pass sphere-sphere collisions, and damps to rest.
 */
export function stepMarblePhysics(
  bodies: MarbleBodyState[],
  delta: number,
  floorYOrOptions: number | MarblePhysicsOptions = ABOUT_FLOOR_Y,
  laneHalfWidthArg: number = MARBLE_LANE_HALF_WIDTH
): void {
  const opts = typeof floorYOrOptions === 'object' ? floorYOrOptions : undefined
  const floorY =
    opts?.floorY ?? (typeof floorYOrOptions === 'number' ? floorYOrOptions : ABOUT_FLOOR_Y)
  const laneHalfWidth = opts?.laneHalfWidth ?? laneHalfWidthArg
  const gravity = -Math.abs(opts?.gravity ?? Math.abs(MARBLE_GRAVITY))
  const restitutionRatio = (opts?.restitutionScale ?? 0.5) / 0.5
  const frontStopZ = opts?.pileStopZ ?? MARBLE_FRONT_STOP_Z
  const pileStartZ = Math.min(MARBLE_PILE_START_Z, frontStopZ - 0.9)
  const tiltAccelX = opts?.tiltAccelX ?? 0
  const tiltAccelZ = opts?.tiltAccelZ ?? 0
  const shakeImpulseY = opts?.shakeImpulseY ?? 0
  const hasActiveTilt = Math.abs(tiltAccelX) > 0.25 || Math.abs(tiltAccelZ) > 0.25

  const dt = Math.min(Math.max(delta, 0), 0.05)
  if (dt <= 0) return

  const len = bodies.length
  const pileHalfWidth = Math.min(MARBLE_PILE_HALF_WIDTH, Math.max(0.65, laneHalfWidth * 0.65))

  for (let i = 0; i < len; i++) {
    const b = bodies[i]
    const prevX = b.x
    const prevZ = b.z

    // Phone shake upward impulse
    if (shakeImpulseY > 0.01 && b.y <= floorY + b.radius + 0.15) {
      b.vy += shakeImpulseY * (0.85 + 0.25 * (i % 3))
    }

    // Gravity and position integration (phone tilt tilts effective gravity in X/Z)
    b.vy += gravity * dt
    if (hasActiveTilt) {
      b.vx += tiltAccelX * dt
      b.vz += tiltAccelZ * dt
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.z += b.vz * dt

    // Floor contact & bounce
    const minY = floorY + b.radius
    if (b.y <= minY) {
      b.y = minY
      if (b.vy < -0.22) {
        const effectiveRestitution = Math.min(0.88, b.restitution * restitutionRatio)
        b.vy = -b.vy * effectiveRestitution
      } else {
        b.vy = 0
      }

      if (hasActiveTilt) {
        const tiltDamp = Math.exp(-dt * 1.1)
        b.vx *= tiltDamp
        b.vz *= tiltDamp
      } else if (b.z < pileStartZ) {
        // Accelerate smoothly forward toward the camera and gently funnel toward center
        b.vz += (b.forwardSpeed - b.vz) * Math.min(1, dt * 3.0)
        b.vx += (-b.x * 0.42 - b.vx) * Math.min(1, dt * 1.4)
      } else {
        // Rolling friction inside the foreground pile zone
        const damp = Math.exp(-dt * 2.4)
        b.vx *= damp
        b.vz *= damp
      }
    }

    // Soft lateral boundary guide keeping piled marbles centered inside viewport
    const activeHalfW = b.z >= pileStartZ ? pileHalfWidth : laneHalfWidth
    const maxLaneX = Math.max(0.45, activeHalfW - b.radius)
    if (b.x > maxLaneX) {
      b.x = maxLaneX
      b.vx = -Math.abs(b.vx) * 0.45
    } else if (b.x < -maxLaneX) {
      b.x = -maxLaneX
      b.vx = Math.abs(b.vx) * 0.45
    }

    // Invisible front & back barriers keeping marbles on the visible mesh floor
    const maxZ = frontStopZ - b.radius
    if (b.z > maxZ) {
      b.z = maxZ
      if (b.vz > 0.08) {
        b.vz = -b.vz * 0.25
      } else {
        b.vz = 0
      }
      b.vx *= 0.72
    }

    const minZ = MARBLE_BACK_STOP_Z + b.radius
    if (b.z < minZ) {
      b.z = minZ
      if (b.vz < -0.08) {
        b.vz = Math.abs(b.vz) * 0.35
      } else {
        b.vz = 0
      }
    }

    // Couple actual floor displacement to sphere rolling angles
    const invRadius = 1 / Math.max(0.05, b.radius)
    b.rotX += (b.z - prevZ) * invRadius
    b.rotZ -= (b.x - prevX) * invRadius
  }

  // Multi-pass elastic sphere-sphere collision resolution for stable 3D piling (zero allocations)
  const iterations = 3
  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < len; i++) {
      const a = bodies[i]
      for (let j = i + 1; j < len; j++) {
        const b = bodies[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dz = b.z - a.z
        const minDist = a.radius + b.radius
        const distSq = dx * dx + dy * dy + dz * dz

        if (distSq > 0.000001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq)
          const nx = dx / dist
          const ny = dy / dist
          const nz = dz / dist

          const massA = a.radius * a.radius * a.radius
          const massB = b.radius * b.radius * b.radius
          const invMassA = 1 / massA
          const invMassB = 1 / massB
          const invMassSum = invMassA + invMassB
          const overlap = minDist - dist

          a.x -= nx * overlap * (invMassA / invMassSum)
          a.y -= ny * overlap * (invMassA / invMassSum)
          a.z -= nz * overlap * (invMassA / invMassSum)
          b.x += nx * overlap * (invMassB / invMassSum)
          b.y += ny * overlap * (invMassB / invMassSum)
          b.z += nz * overlap * (invMassB / invMassSum)

          // Clamp above floor, transferring blocked downward separation upward
          const minYA = floorY + a.radius
          const minYB = floorY + b.radius
          if (a.y < minYA) {
            const deficit = minYA - a.y
            a.y = minYA
            b.y += deficit
          }
          if (b.y < minYB) {
            const deficit = minYB - b.y
            b.y = minYB
            a.y = Math.max(minYA, a.y + deficit)
          }

          // Clamp behind front stop barrier, transferring blocked forward push backward
          const maxZA = frontStopZ - a.radius
          const maxZB = frontStopZ - b.radius
          if (a.z > maxZA) {
            const excess = a.z - maxZA
            a.z = maxZA
            b.z -= excess
          }
          if (b.z > maxZB) {
            const excess = b.z - maxZB
            b.z = maxZB
            a.z = Math.min(maxZA, a.z - excess)
          }

          // Impulse exchange on first pass
          if (iter === 0) {
            const rvx = b.vx - a.vx
            const rvy = b.vy - a.vy
            const rvz = b.vz - a.vz
            const velAlongNormal = rvx * nx + rvy * ny + rvz * nz

            if (velAlongNormal < 0) {
              const e = 0.45
              const jImpulse = (-(1 + e) * velAlongNormal) / invMassSum
              a.vx -= jImpulse * invMassA * nx
              a.vy -= jImpulse * invMassA * ny
              a.vz -= jImpulse * invMassA * nz
              b.vx += jImpulse * invMassB * nx
              b.vy += jImpulse * invMassB * ny
              b.vz += jImpulse * invMassB * nz
            }
          }
        }
      }
    }
  }

  // Sleep tiny residual jitter when marbles have settled without active tilt
  if (!hasActiveTilt) {
    for (let i = 0; i < len; i++) {
      const b = bodies[i]
      if (b.z >= pileStartZ) {
        if (Math.abs(b.vx) < 0.015) b.vx = 0
        if (Math.abs(b.vz) < 0.015) b.vz = 0
        if (b.y <= floorY + b.radius + 0.002 && Math.abs(b.vy) < 0.05) b.vy = 0
      }
    }
  }
}
