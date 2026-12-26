/**
 * Pure in-place floor force solvers: cursor Gaussian gravity wells, curved floor
 * restitution/friction/lane drive, anti-stall guidance, and booster pads.
 */
import { computeGaussianFalloff } from '@/features/marbles/math/marbleFloorSurface'
import {
  MarbleBodyState,
  ResolvedStepConfig,
  wakeMarbleBody,
} from '@/features/marbles/math/marblePhysicsTypes'
import {
  AcceleratorPadSpec,
  SKATEPARK_CENTER_X,
  SKATEPARK_CENTER_Z,
} from '@/features/marbles/math/marbleSkateparkTypes'

const FLOOR_BOUNCE_THRESHOLD = 0.55

/**
 * Applies Gaussian cursor gravity-well attraction (+1) or repulsion (-1) in place,
 * waking sleeping marbles when field strength exceeds the wake threshold.
 */
export function applyCursorGravityWell(
  b: MarbleBodyState,
  dt: number,
  cfg: ResolvedStepConfig
): void {
  const wdx = cfg.cursorWorldX - b.x
  const wdz = cfg.cursorWorldZ - b.z
  const distSq = wdx * wdx + wdz * wdz
  const wdist = Math.sqrt(distSq)
  if (wdist <= 0.05) return

  const gaussian = computeGaussianFalloff(distSq, cfg.gravityWellRadius)
  if (b.isSleeping && gaussian > 0.03) {
    wakeMarbleBody(b)
  }
  if (!b.isSleeping) {
    const force = gaussian * cfg.gravityWellStrength * cfg.gravityWellSign
    b.vx += (wdx / wdist) * force * dt
    b.vz += (wdz / wdist) * force * dt
  }
}

/**
 * Nudges stalled mayhem marbles toward the nearest skatepark accelerator pad (or arena center).
 */
export function applyMayhemAntiStall(
  b: MarbleBodyState,
  dt: number,
  acceleratorPads: AcceleratorPadSpec[] | undefined
): void {
  const horizSpeed = Math.hypot(b.vx, b.vz)
  if (horizSpeed >= 1.35) return

  let targetX = SKATEPARK_CENTER_X
  let targetZ = SKATEPARK_CENTER_Z
  if (acceleratorPads && acceleratorPads.length > 0) {
    let bestDistSq = Infinity
    for (let p = 0; p < acceleratorPads.length; p++) {
      const pad = acceleratorPads[p]
      const pdx = pad.x - b.x
      const pdz = pad.z - b.z
      const dSq = pdx * pdx + pdz * pdz
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        targetX = pad.x
        targetZ = pad.z
      }
    }
  }
  const pullDx = targetX - b.x
  const pullDz = targetZ - b.z
  const pullDist = Math.hypot(pullDx, pullDz)
  if (pullDist > 0.05) {
    b.vx += (pullDx / pullDist) * 3.8 * dt
    b.vz += (pullDz / pullDist) * 3.8 * dt
  }
}

/**
 * Resolves curved floor restitution along `(nx, ny, nz)`, rolling friction, and forward lane drive in place.
 */
export function resolveFloorContactAndDrive(
  b: MarbleBodyState,
  dt: number,
  minY: number,
  nx: number,
  ny: number,
  nz: number,
  cfg: ResolvedStepConfig
): void {
  b.y = minY
  const vDotN = b.vx * nx + b.vy * ny + b.vz * nz
  if (vDotN < -FLOOR_BOUNCE_THRESHOLD) {
    const effectiveRestitution = cfg.mayhemMode
      ? Math.min(0.88, Math.max(0.62, b.restitution * cfg.restitutionRatio * 1.15))
      : Math.min(0.88, b.restitution * cfg.restitutionRatio)
    const impulse = (1 + effectiveRestitution) * vDotN
    b.vx -= impulse * nx
    b.vy -= impulse * ny
    b.vz -= impulse * nz
  } else if (vDotN < 0) {
    b.vx -= vDotN * nx
    b.vy -= vDotN * ny
    b.vz -= vDotN * nz
  }

  if (cfg.mayhemMode) {
    // Low skatepark floor rolling drag so marbles carry speed across pads and ramps
    const parkDamp = Math.exp(-dt * 0.35)
    b.vx *= parkDamp
    b.vz *= parkDamp
    if (!cfg.hasActiveTilt) {
      applyMayhemAntiStall(b, dt, cfg.acceleratorPads)
    }
    return
  }

  if (cfg.hasActiveTilt) {
    const tiltDamp = Math.exp(-dt * 1.1)
    b.vx *= tiltDamp
    b.vz *= tiltDamp
    return
  }

  if (!b.hasJoinedPile && b.z < cfg.pileStartZ) {
    // Drive only marbles that haven't reached the pile yet
    b.vz += (b.forwardSpeed - b.vz) * Math.min(1, dt * 3.0)
    b.vx += (-b.x * 0.42 - b.vx) * Math.min(1, dt * 1.4)
    return
  }

  // Smooth hard-floor rolling friction (lower during active gravity-well/lens rolling)
  const rollingDrag = cfg.hasActiveWell || cfg.hasActiveFloorLens ? 0.45 : 1.15
  const damp = Math.exp(-dt * rollingDrag)
  b.vx *= damp
  b.vz *= damp
}

/**
 * Applies directional thrust and centerline alignment when a marble crosses a booster pad.
 */
export function applyAcceleratorPads(
  b: MarbleBodyState,
  dt: number,
  acceleratorPads: AcceleratorPadSpec[]
): void {
  const halfPadMargin = b.radius * 0.5
  for (let p = 0; p < acceleratorPads.length; p++) {
    const pad = acceleratorPads[p]
    const maxSpan = Math.max(pad.length, pad.width) * 0.5 + halfPadMargin
    const dx = b.x - pad.x
    if (dx > maxSpan || dx < -maxSpan) continue
    const dz = b.z - pad.z
    if (dz > maxSpan || dz < -maxSpan) continue

    const along = dx * pad.dirX + dz * pad.dirZ
    const across = -dx * pad.dirZ + dz * pad.dirX
    if (
      Math.abs(along) > pad.length * 0.5 + halfPadMargin ||
      Math.abs(across) > pad.width * 0.5 + halfPadMargin
    ) {
      continue
    }

    const vAlong = b.vx * pad.dirX + b.vz * pad.dirZ
    const vAcross = -b.vx * pad.dirZ + b.vz * pad.dirX

    // Immediate floor boost + strong continuous thrust along pad arrow direction
    const minEntryBoost = Math.max(vAlong, 4.6) - vAlong
    const accelDv =
      vAlong < pad.targetSpeed ? Math.min(pad.boostAccel * dt, pad.targetSpeed - vAlong) : 0
    const dvAlong = Math.max(minEntryBoost, accelDv)

    // Snap perpendicular velocity strongly toward the pad axis so marbles launch straight
    const perpDamped = vAcross * Math.exp(-dt * 9.0) - across * 4.5 * dt
    const newAlong = vAlong + dvAlong
    b.vx = pad.dirX * newAlong - pad.dirZ * perpDamped
    b.vz = pad.dirZ * newAlong + pad.dirX * perpDamped
  }
}
