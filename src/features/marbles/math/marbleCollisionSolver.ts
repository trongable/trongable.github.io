/**
 * Pure in-place sphere-vs-sphere collision and arena/lane bound clamping solvers
 * for marble bodies. Zero per-frame allocations.
 */
import {
  MarbleBodyState,
  ResolvedStepConfig,
  wakeMarbleBody,
} from '@/features/marbles/math/marblePhysicsTypes'
import { SKATEPARK_ARENA_HALF_X } from '@/features/marbles/math/marbleSkateparkTypes'
import {
  SphereFloorContact,
  evaluateSphereFloorContact,
} from '@/features/marbles/math/marbleFloorSurface'

const SPHERE_RESTITUTION_THRESHOLD = 0.75

const PAIR_FLOOR_A_SCRATCH: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }
const PAIR_FLOOR_B_SCRATCH: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }

function getActiveMaxHalfX(b: MarbleBodyState, cfg: ResolvedStepConfig): number {
  const activeHalfW = cfg.mayhemMode
    ? SKATEPARK_ARENA_HALF_X
    : b.hasJoinedPile || b.z >= cfg.pileStartZ
      ? cfg.pileHalfWidth
      : cfg.laneHalfWidth
  return Math.max(0.45, activeHalfW - b.radius)
}

/** Clamps a marble body to horizontal lane/arena and front/back Z bounds in place. */
export function clampBodyToBounds(b: MarbleBodyState, cfg: ResolvedStepConfig): void {
  const maxLaneX = getActiveMaxHalfX(b, cfg)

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
    const maxXA = getActiveMaxHalfX(a, cfg)
    const maxXB = getActiveMaxHalfX(b, cfg)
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
    const maxXA = getActiveMaxHalfX(a, cfg)
    const maxXB = getActiveMaxHalfX(b, cfg)
    if (!a.isSleeping && a.x >= maxXA - 0.001 && a.vx > 0 && a.hasJoinedPile) a.vx = 0
    if (!a.isSleeping && a.x <= -maxXA + 0.001 && a.vx < 0 && a.hasJoinedPile) a.vx = 0
    if (!b.isSleeping && b.x >= maxXB - 0.001 && b.vx > 0 && b.hasJoinedPile) b.vx = 0
    if (!b.isSleeping && b.x <= -maxXB + 0.001 && b.vx < 0 && b.hasJoinedPile) b.vx = 0
    if (!a.isSleeping && a.z >= maxZA - 0.001 && a.vz > 0 && a.hasJoinedPile) a.vz = 0
    if (!b.isSleeping && b.z >= maxZB - 0.001 && b.vz > 0 && b.hasJoinedPile) b.vz = 0
  }
}
