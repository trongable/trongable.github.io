/**
 * Pure in-place collision, arena-bound clamping, quaternion roll coupling, and
 * sleep-latch solvers for marble bodies. Zero per-frame allocations.
 */
import type { MarbleBodyState, ResolvedStepConfig } from '@/features/marbles/math/marblePhysics'
import { SKATEPARK_ARENA_HALF_X } from '@/features/marbles/math/marbleSkatepark'
import {
  RAMP_CONTACT_SCRATCH,
  wakeMarbleBody,
} from '@/features/marbles/math/marbleSkateparkSolver'
import {
  SphereFloorContact,
  evaluateSphereFloorContact,
} from '@/features/marbles/math/marbleFloorSurface'

const SPHERE_RESTITUTION_THRESHOLD = 0.75
const SLEEP_SETTLE_SECONDS = 0.35
const WELL_PINNED_SETTLE_SECONDS = 0.5
const CALM_HORIZ_SPEED_THRESHOLD = 0.045
const CALM_VERT_SPEED_THRESHOLD = 0.12
const WELL_PINNED_SPEED_THRESHOLD = 0.025
const WELL_INFLUENCE_GAUSSIAN_THRESHOLD = 0.03

const CONTACT_NORMAL_SCRATCH = { x: 0, y: 1, z: 0 }
const PAIR_FLOOR_A_SCRATCH: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }
const PAIR_FLOOR_B_SCRATCH: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }
const ROLL_FLOOR_SCRATCH: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }

/** Clamps a marble body to horizontal lane/arena and front/back Z bounds in place. */
export function clampBodyToBounds(b: MarbleBodyState, cfg: ResolvedStepConfig): void {
  const activeHalfW = cfg.mayhemMode
    ? SKATEPARK_ARENA_HALF_X
    : b.hasJoinedPile || b.z >= cfg.pileStartZ
      ? cfg.pileHalfWidth
      : cfg.laneHalfWidth
  const maxLaneX = Math.max(0.45, activeHalfW - b.radius)

  if (b.x > maxLaneX) {
    b.x = maxLaneX
    b.vx = cfg.mayhemMode
      ? -Math.max(Math.abs(b.vx) * 0.78, 0.9)
      : Math.abs(b.vx) > 0.4
        ? -Math.abs(b.vx) * 0.35
        : 0
  } else if (b.x < -maxLaneX) {
    b.x = -maxLaneX
    b.vx = cfg.mayhemMode
      ? Math.max(Math.abs(b.vx) * 0.78, 0.9)
      : Math.abs(b.vx) > 0.4
        ? Math.abs(b.vx) * 0.35
        : 0
  }

  const maxZ = cfg.effectiveFrontStopZ - b.radius
  if (b.z > maxZ) {
    b.z = maxZ
    b.hasJoinedPile = true
    if (cfg.mayhemMode) {
      b.vz = -Math.max(Math.abs(b.vz) * 0.78, 0.9)
    } else {
      b.vz = b.vz > 0.35 ? -b.vz * 0.22 : 0
      b.vx *= 0.72
    }
  }

  const minZ = cfg.effectiveBackStopZ + b.radius
  if (b.z < minZ) {
    b.z = minZ
    if (cfg.mayhemMode) {
      b.vz = Math.max(Math.abs(b.vz) * 0.78, 0.9)
    } else {
      b.vz = b.vz < -0.35 ? Math.abs(b.vz) * 0.3 : 0
    }
  }
}

/**
 * Resolves positional overlap and elastic impulse between two marbles in place.
 */
export function resolveSpherePair(
  a: MarbleBodyState,
  b: MarbleBodyState,
  iter: number,
  cfg: ResolvedStepConfig
): void {
  if (a.isSleeping && b.isSleeping) return

  const { effectiveFrontStopZ } = cfg

  const minDist = a.radius + b.radius
  const dx = b.x - a.x
  if (dx >= minDist || dx <= -minDist) return
  const dz = b.z - a.z
  if (dz >= minDist || dz <= -minDist) return
  const dy = b.y - a.y
  if (dy >= minDist || dy <= -minDist) return

  const distSq = dx * dx + dy * dy + dz * dz
  if (distSq <= 0.000001 || distSq >= minDist * minDist) return

  const dist = Math.sqrt(distSq)
  const nx = dx / dist
  const ny = dy / dist
  const nz = dz / dist

  // Propagate pile membership backward when colliding near the foreground pile
  const pileReachZ = cfg.pileStartZ - Math.max(1.5, 4.1 - cfg.pileHalfWidth * 0.75)
  if ((a.hasJoinedPile || b.hasJoinedPile) && Math.max(a.z, b.z) >= pileReachZ) {
    a.hasJoinedPile = true
    b.hasJoinedPile = true
  }

  // Wake a sleeping neighbor only on genuine inward normal impact (not resting gravity tick or tangential slide)
  const relVx = b.vx - a.vx
  const relVy = b.vy - a.vy
  const relVz = b.vz - a.vz
  const velAlongNormal = relVx * nx + relVy * ny + relVz * nz
  const impactSpeed = Math.hypot(relVx, relVy, relVz)
  const shouldWake =
    cfg.hasActiveWell || cfg.hasActiveFloorLens ? impactSpeed > 0.06 : -velAlongNormal > 0.22
  if (shouldWake) {
    if (a.isSleeping) wakeMarbleBody(a)
    if (b.isSleeping) wakeMarbleBody(b)
  }

  const massA = a.radius * a.radius * a.radius
  const massB = b.radius * b.radius * b.radius
  const invMassA = a.isSleeping ? 0 : 1 / massA
  const invMassB = b.isSleeping ? 0 : 1 / massB
  const invMassSum = invMassA + invMassB
  if (invMassSum <= 0) return

  const overlap = minDist - dist
  a.x -= nx * overlap * (invMassA / invMassSum)
  a.y -= ny * overlap * (invMassA / invMassSum)
  a.z -= nz * overlap * (invMassA / invMassSum)
  b.x += nx * overlap * (invMassB / invMassSum)
  b.y += ny * overlap * (invMassB / invMassSum)
  b.z += nz * overlap * (invMassB / invMassSum)

  evaluateSphereFloorContact(a.x, a.z, a.radius, cfg, PAIR_FLOOR_A_SCRATCH)
  evaluateSphereFloorContact(b.x, b.z, b.radius, cfg, PAIR_FLOOR_B_SCRATCH)
  const minYA = PAIR_FLOOR_A_SCRATCH.minY
  const minYB = PAIR_FLOOR_B_SCRATCH.minY
  if (!a.isSleeping && a.y < minYA) {
    const deficit = minYA - a.y
    a.y = minYA
    if (!b.isSleeping) b.y += deficit
  }
  if (!b.isSleeping && b.y < minYB) {
    const deficit = minYB - b.y
    b.y = minYB
    if (!a.isSleeping) a.y = Math.max(minYA, a.y + deficit)
  }

  const maxZA = effectiveFrontStopZ - a.radius
  const maxZB = effectiveFrontStopZ - b.radius
  if (!a.isSleeping && a.z > maxZA) {
    const excess = a.z - maxZA
    a.z = maxZA
    if (!b.isSleeping) b.z -= excess
  }
  if (!b.isSleeping && b.z > maxZB) {
    const excess = b.z - maxZB
    b.z = maxZB
    if (!a.isSleeping) a.z = Math.min(maxZA, a.z - excess)
  }

  if (!cfg.mayhemMode) {
    const activeHalfWA = a.hasJoinedPile || a.z >= cfg.pileStartZ ? cfg.pileHalfWidth : cfg.laneHalfWidth
    const activeHalfWB = b.hasJoinedPile || b.z >= cfg.pileStartZ ? cfg.pileHalfWidth : cfg.laneHalfWidth
    const maxXA = Math.max(0.45, activeHalfWA - a.radius)
    const maxXB = Math.max(0.45, activeHalfWB - b.radius)
    if (!a.isSleeping && a.x > maxXA) {
      const excess = a.x - maxXA
      a.x = maxXA
      if (!b.isSleeping) b.x -= excess
    } else if (!a.isSleeping && a.x < -maxXA) {
      const excess = -maxXA - a.x
      a.x = -maxXA
      if (!b.isSleeping) b.x += excess
    }
    if (!b.isSleeping && b.x > maxXB) {
      const excess = b.x - maxXB
      b.x = maxXB
      if (!a.isSleeping) a.x = Math.max(-maxXA, a.x - excess)
    } else if (!b.isSleeping && b.x < -maxXB) {
      const excess = -maxXB - b.x
      b.x = -maxXB
      if (!a.isSleeping) a.x = Math.min(maxXA, a.x + excess)
    }
  }

  const postVelAlongNormal = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz
  if (postVelAlongNormal >= 0) return

  const isRestingContact = -postVelAlongNormal <= SPHERE_RESTITUTION_THRESHOLD
  if (iter !== 0) {
    if (isRestingContact && !cfg.hasActiveWell && !cfg.hasActiveFloorLens) {
      const jRest = -postVelAlongNormal / invMassSum
      if (!a.isSleeping) {
        a.vx -= jRest * invMassA * nx
        a.vy -= jRest * invMassA * ny
        a.vz -= jRest * invMassA * nz
      }
      if (!b.isSleeping) {
        b.vx += jRest * invMassB * nx
        b.vy += jRest * invMassB * ny
        b.vz += jRest * invMassB * nz
      }
      if (!a.isSleeping && a.y <= minYA + 0.002 && a.vy < 0) a.vy = 0
      if (!b.isSleeping && b.y <= minYB + 0.002 && b.vy < 0) b.vy = 0
    }
    return
  }

  const e = isRestingContact ? 0.0 : 0.42
  const jImpulse = (-(1 + e) * postVelAlongNormal) / invMassSum
  if (!a.isSleeping) {
    a.vx -= jImpulse * invMassA * nx
    a.vy -= jImpulse * invMassA * ny
    a.vz -= jImpulse * invMassA * nz
  }
  if (!b.isSleeping) {
    b.vx += jImpulse * invMassB * nx
    b.vy += jImpulse * invMassB * ny
    b.vz += jImpulse * invMassB * nz
  }

  // Only damp micro-jitter on near-stationary resting contacts inside the pile when no gravity well is driving motion
  if (
    !cfg.hasActiveWell &&
    !cfg.hasActiveFloorLens &&
    a.hasJoinedPile &&
    b.hasJoinedPile &&
    impactSpeed < 0.24
  ) {
    if (!a.isSleeping) {
      a.vx *= 0.84
      a.vy *= 0.80
      a.vz *= 0.84
    }
    if (!b.isSleeping) {
      b.vx *= 0.84
      b.vy *= 0.80
      b.vz *= 0.84
    }
  }

  if (!a.isSleeping && a.y <= minYA + 0.002 && a.vy < 0) a.vy = 0
  if (!b.isSleeping && b.y <= minYB + 0.002 && b.vy < 0) b.vy = 0
  if (!cfg.mayhemMode) {
    const activeHalfWA = a.hasJoinedPile || a.z >= cfg.pileStartZ ? cfg.pileHalfWidth : cfg.laneHalfWidth
    const activeHalfWB = b.hasJoinedPile || b.z >= cfg.pileStartZ ? cfg.pileHalfWidth : cfg.laneHalfWidth
    const maxXA = Math.max(0.45, activeHalfWA - a.radius)
    const maxXB = Math.max(0.45, activeHalfWB - b.radius)
    if (!a.isSleeping && a.x >= maxXA - 0.001 && a.vx > 0 && a.hasJoinedPile) a.vx = 0
    if (!a.isSleeping && a.x <= -maxXA + 0.001 && a.vx < 0 && a.hasJoinedPile) a.vx = 0
    if (!b.isSleeping && b.x >= maxXB - 0.001 && b.vx > 0 && b.hasJoinedPile) b.vx = 0
    if (!b.isSleeping && b.x <= -maxXB + 0.001 && b.vx < 0 && b.hasJoinedPile) b.vx = 0
    if (!a.isSleeping && a.z >= maxZA - 0.001 && a.vz > 0 && a.hasJoinedPile) a.vz = 0
    if (!b.isSleeping && b.z >= maxZB - 0.001 && b.vz > 0 && b.hasJoinedPile) b.vz = 0
  }
}

function applyWorldAxisAngle(
  b: MarbleBodyState,
  ax: number,
  ay: number,
  az: number,
  angle: number
): void {
  const half = angle * 0.5
  const s = Math.sin(half)
  const dw = Math.cos(half)
  const dx = ax * s
  const dy = ay * s
  const dz = az * s

  const qx = b.qx
  const qy = b.qy
  const qz = b.qz
  const qw = b.qw

  const rx = dw * qx + dx * qw + dy * qz - dz * qy
  const ry = dw * qy - dx * qz + dy * qw + dz * qx
  const rz = dw * qz + dx * qy - dy * qx + dz * qw
  const rw = dw * qw - dx * qx - dy * qy - dz * qz

  const norm = Math.hypot(rx, ry, rz, rw)
  if (norm > 1e-8) {
    const inv = 1 / norm
    b.qx = rx * inv
    b.qy = ry * inv
    b.qz = rz * inv
    b.qw = rw * inv
  }
}

/**
 * Couples world-axis quaternion rolling from net displacement across floor, ramps, and flight.
 */
export function coupleMarbleRolls(
  bodies: MarbleBodyState[],
  dt: number,
  cfg: ResolvedStepConfig
): void {
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]
    if (b.isSleeping) continue

    const invRadius = 1 / Math.max(0.05, b.radius)
    let onFloor = false
    let onRamp = false
    if (cfg.mayhemMode && RAMP_CONTACT_SCRATCH.hasContact[i]) {
      onRamp = true
      CONTACT_NORMAL_SCRATCH.x = RAMP_CONTACT_SCRATCH.nx[i]
      CONTACT_NORMAL_SCRATCH.y = RAMP_CONTACT_SCRATCH.ny[i]
      CONTACT_NORMAL_SCRATCH.z = RAMP_CONTACT_SCRATCH.nz[i]
    } else {
      evaluateSphereFloorContact(b.x, b.z, b.radius, cfg, ROLL_FLOOR_SCRATCH)
      if (b.y <= ROLL_FLOOR_SCRATCH.minY + 0.03) {
        onFloor = true
        CONTACT_NORMAL_SCRATCH.x = ROLL_FLOOR_SCRATCH.nx
        CONTACT_NORMAL_SCRATCH.y = ROLL_FLOOR_SCRATCH.ny
        CONTACT_NORMAL_SCRATCH.z = ROLL_FLOOR_SCRATCH.nz
      }
    }

    if (onFloor || onRamp) {
      const nx = CONTACT_NORMAL_SCRATCH.x
      const ny = CONTACT_NORMAL_SCRATCH.y
      const nz = CONTACT_NORMAL_SCRATCH.z
      const dx = b.x - b.prevX
      const dy = onFloor && !cfg.hasActiveFloorLens ? 0 : b.y - b.prevY
      const dz = b.z - b.prevZ
      const ds = Math.hypot(dx, dy, dz)

      if (ds > 1e-7) {
        const ax = ny * dz - nz * dy
        const ay = nz * dx - nx * dz
        const az = nx * dy - ny * dx
        const axisLen = Math.hypot(ax, ay, az)
        if (axisLen > 1e-8) {
          applyWorldAxisAngle(b, ax / axisLen, ay / axisLen, az / axisLen, ds * invRadius)
        }
        b.spinX = (dz * invRadius) / dt
        b.spinZ = -(dx * invRadius) / dt
        b.rotX += dz * invRadius
        b.rotZ -= dx * invRadius
      } else {
        b.spinX *= 0.75
        b.spinZ *= 0.75
      }
    } else {
      const dRotX = b.spinX * dt
      const dRotZ = b.spinZ * dt
      const dTheta = Math.hypot(dRotX, dRotZ)
      if (dTheta > 1e-7) {
        applyWorldAxisAngle(b, dRotX / dTheta, 0, dRotZ / dTheta, dTheta)
        b.rotX += dRotX
        b.rotZ += dRotZ
      }
    }
  }
}

/** Locks settled pile marbles to zero velocity/spin after calm settling without braking active rolls. */
export function updateSleepLatch(
  bodies: MarbleBodyState[],
  dt: number,
  cfg?: ResolvedStepConfig
): void {
  const checkWell = Boolean(cfg && (cfg.hasActiveWell || cfg.hasActiveFloorLens))
  const wellRadius = cfg ? Math.max(0.5, cfg.gravityWellRadius) : 2.0
  const inv2R2 = 1 / (2 * wellRadius * wellRadius)

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]
    if (b.isSleeping || !b.hasJoinedPile) continue

    let inActiveWell = false
    if (checkWell && cfg) {
      const dx = b.x - cfg.cursorWorldX
      const dz = b.z - cfg.cursorWorldZ
      const gaussian = Math.exp(-(dx * dx + dz * dz) * inv2R2)
      inActiveWell = gaussian > WELL_INFLUENCE_GAUSSIAN_THRESHOLD
    }

    const horizSpeed = Math.hypot(b.vx, b.vz)
    if (inActiveWell) {
      if (horizSpeed < WELL_PINNED_SPEED_THRESHOLD && Math.abs(b.vy) < 0.08) {
        b.sleepTimer += dt
        if (b.sleepTimer >= WELL_PINNED_SETTLE_SECONDS) {
          b.vx = 0
          b.vy = 0
          b.vz = 0
          b.spinX = 0
          b.spinZ = 0
          b.isSleeping = true
        }
      } else {
        b.sleepTimer = 0
      }
      continue
    }

    const netDispSpeed =
      Math.hypot(b.x - b.prevX, b.y - b.prevY, b.z - b.prevZ) / Math.max(1e-4, dt)
    const isCalmVelocity =
      horizSpeed < CALM_HORIZ_SPEED_THRESHOLD && Math.abs(b.vy) < CALM_VERT_SPEED_THRESHOLD
    const isWedgedCalm =
      !checkWell && netDispSpeed < 0.025 && horizSpeed < 0.22 && Math.abs(b.vy) < 0.25

    if (isCalmVelocity || isWedgedCalm) {
      const settleDamp = Math.exp(-dt * 4.0)
      b.vx *= settleDamp
      b.vz *= settleDamp
      b.sleepTimer += dt
      if (b.sleepTimer >= SLEEP_SETTLE_SECONDS) {
        b.vx = 0
        b.vy = 0
        b.vz = 0
        b.spinX = 0
        b.spinZ = 0
        b.isSleeping = true
      }
    } else {
      b.sleepTimer = 0
    }
  }
}
