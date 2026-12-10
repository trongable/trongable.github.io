/**
 * Pure in-place force and surface-contact solvers for marble rolling, cursor gravity wells,
 * skatepark accelerator pads, and ramp surface/wall collisions. Zero per-frame allocations.
 */
import type { MarbleBodyState, ResolvedStepConfig } from '@/features/marbles/math/marblePhysics'
import {
  AcceleratorPadSpec,
  evaluateRampHeight,
  evaluateRampSlope,
  RampSpec,
  SKATEPARK_CENTER_X,
  SKATEPARK_CENTER_Z,
} from '@/features/marbles/math/marbleSkatepark'
import {
  FloorSurfaceSample,
  evaluateFloorSurfaceAt,
} from '@/features/marbles/math/marbleFloorSurface'

const FLOOR_BOUNCE_THRESHOLD = 0.55

const RAMP_FLOOR_SCRATCH: FloorSurfaceSample = {
  y: 0,
  dhdx: 0,
  dhdz: 0,
  nx: 0,
  ny: 1,
  nz: 0,
  gaussian: 0,
}

/** Pre-allocated per-marble ramp contact normals shared with `coupleMarbleRolls`. */
export const RAMP_CONTACT_SCRATCH = {
  nx: [] as number[],
  ny: [] as number[],
  nz: [] as number[],
  hasContact: [] as boolean[],
}

/** Wakes a sleeping marble body in place. */
export function wakeMarbleBody(body: MarbleBodyState): void {
  body.isSleeping = false
  body.sleepTimer = 0
}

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
  const wdist = Math.sqrt(wdx * wdx + wdz * wdz)
  if (wdist <= 0.05) return

  const r = cfg.gravityWellRadius
  const gaussian = Math.exp(-(wdist * wdist) / (2 * r * r))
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

/**
 * Resolves skatepark ramp curved deck, rounded lip/entry, solid side walls, and vertical back wall
 * as a closed solid wedge relative to the curved floor heightfield (zero allocations).
 */
export function resolveRampSurfaceAndWalls(
  b: MarbleBodyState,
  bodyIdx: number,
  dt: number,
  cfg: ResolvedStepConfig,
  ramps: RampSpec[],
  applyBoost: boolean = true
): void {
  if (applyBoost) {
    RAMP_CONTACT_SCRATCH.hasContact[bodyIdx] = false
  }
  evaluateFloorSurfaceAt(b.x, b.z, cfg, RAMP_FLOOR_SCRATCH)
  const localFloorY = RAMP_FLOOR_SCRATCH.y
  const radius = b.radius
  const radiusSq = radius * radius

  for (let rIdx = 0; rIdx < ramps.length; rIdx++) {
    const ramp = ramps[rIdx]
    const halfLen = ramp.length * 0.5
    const halfW = ramp.width * 0.5
    const maxSpan = Math.max(halfLen, halfW) + radius + 0.15

    const dx = b.x - ramp.x
    if (dx > maxSpan || dx < -maxSpan) continue
    const dz = b.z - ramp.z
    if (dz > maxSpan || dz < -maxSpan) continue

    const along = dx * ramp.dirX + dz * ramp.dirZ
    const across = -dx * ramp.dirZ + dz * ramp.dirX
    const yRel = b.y - localFloorY

    if (
      Math.abs(across) > halfW + radius ||
      along < -halfLen - radius ||
      along > halfLen + radius ||
      yRel > ramp.height + radius
    ) {
      continue
    }

    const prevDx = b.prevX - ramp.x
    const prevDz = b.prevZ - ramp.z
    const prevAlong = prevDx * ramp.dirX + prevDz * ramp.dirZ
    const prevAcross = -prevDx * ramp.dirZ + prevDz * ramp.dirX

    const invLen = 1 / Math.max(0.2, ramp.length)
    const clampedAlong = Math.max(-halfLen, Math.min(halfLen, along))
    const wallTopH = evaluateRampHeight(ramp, (clampedAlong + halfLen) * invLen)

    // Closest point (s, hS) on the concave deck curve s in [-halfLen, +halfLen]
    let s = clampedAlong
    for (let it = 0; it < 3; it++) {
      const uS = (s + halfLen) * invLen
      const hS = evaluateRampHeight(ramp, uS)
      const mS = evaluateRampSlope(ramp, uS)
      const ds = (along - s + mS * (yRel - hS)) / (1 + mS * mS)
      s = Math.max(-halfLen, Math.min(halfLen, s + ds))
    }
    const uStar = (s + halfLen) * invLen
    const hStar = evaluateRampHeight(ramp, uStar)
    const mStar = evaluateRampSlope(ramp, uStar)
    const invNL = 1 / Math.sqrt(mStar * mStar + 1)
    const deckNAlong = -mStar * invNL
    const deckNY = invNL
    const signedDeckDist = (along - s) * deckNAlong + (yRel - hStar) * deckNY

    const penDeck = radius - signedDeckDist
    const penBack = halfLen + radius - along
    const penSide = halfW + radius - Math.abs(across)

    // 1. Vertical Back Wall (at along = +halfLen, yRel < ramp.height)
    const approachingBack =
      along > halfLen ||
      (prevAlong >= halfLen - 0.02 && yRel < ramp.height - 0.02) ||
      (signedDeckDist < 0 && penBack > 0 && penBack <= penDeck && penBack <= penSide && yRel < ramp.height - 0.02)

    if (approachingBack && yRel < ramp.height - 0.01 && Math.abs(across) < halfW + radius) {
      if (Math.abs(across) <= halfW) {
        const push = halfLen + radius - along
        b.x += ramp.dirX * push
        b.z += ramp.dirZ * push
        const vAlong = b.vx * ramp.dirX + b.vz * ramp.dirZ
        if (vAlong < 0) {
          const vRebound = Math.max(-vAlong * 0.78, 1.4) - vAlong
          b.vx += ramp.dirX * vRebound
          b.vz += ramp.dirZ * vRebound
        }
        const vAcross = -b.vx * ramp.dirZ + b.vz * ramp.dirX
        if (Math.abs(vAcross) < 0.8) {
          const slideSign = across >= 0 ? 1 : -1
          b.vx += -ramp.dirZ * slideSign * 0.65
          b.vz += ramp.dirX * slideSign * 0.65
        }
      } else {
        const cornerAcross = across >= 0 ? halfW : -halfW
        const cAlong = along - halfLen
        const cAcross = across - cornerAcross
        const cDist = Math.hypot(cAlong, cAcross)
        if (cDist > 1e-6 && cDist < radius) {
          const nA = cAlong / cDist
          const nAc = cAcross / cDist
          const push = radius - cDist
          const wnx = ramp.dirX * nA - ramp.dirZ * nAc
          const wnz = ramp.dirZ * nA + ramp.dirX * nAc
          b.x += wnx * push
          b.z += wnz * push
          const vn = b.vx * wnx + b.vz * wnz
          if (vn < 0) {
            b.vx -= 1.65 * vn * wnx
            b.vz -= 1.65 * vn * wnz
          }
        }
      }
      continue
    }

    // 2. Solid Vertical Side Walls (at |across| = halfW, yRel < wallTopH)
    const approachingSide =
      Math.abs(across) > halfW ||
      (Math.abs(prevAcross) >= halfW - 0.02 && yRel < wallTopH - 0.02) ||
      (signedDeckDist < 0 && penSide > 0 && penSide < penDeck && yRel < wallTopH - 0.04)

    if (approachingSide && yRel < wallTopH - 0.01 && along >= -halfLen - radius * 0.5 && along <= halfLen) {
      const sideSign = across >= 0 ? 1 : -1
      const targetAcross = sideSign * (halfW + radius)
      const pushAcross = targetAcross - across
      b.x += -ramp.dirZ * pushAcross
      b.z += ramp.dirX * pushAcross
      const vAcross = -b.vx * ramp.dirZ + b.vz * ramp.dirX
      if (vAcross * sideSign < 0) {
        const reboundV = sideSign * Math.max(Math.abs(vAcross) * 0.7, 0.55)
        const dvAcross = reboundV - vAcross
        b.vx += -ramp.dirZ * dvAcross
        b.vz += ramp.dirX * dvAcross
      }
      continue
    }

    // 3. Curved Deck, Top Launch Lip, Entry Edge & Side-Wall Top Edge
    const clampedAcross = Math.max(-halfW, Math.min(halfW, across))
    const dAlong = along - s
    const dY = yRel - hStar
    const dAcross = across - clampedAcross

    let nLocalAlong = 0
    let nLocalY = 1
    let nLocalAcross = 0
    let hasDeckContact = false

    if (Math.abs(across) <= halfW && signedDeckDist < 0) {
      // Sphere center penetrated below the curved deck surface: push cleanly out along deck normal
      const push = radius - signedDeckDist
      b.x += ramp.dirX * deckNAlong * push
      b.z += ramp.dirZ * deckNAlong * push
      b.y += deckNY * push
      nLocalAlong = deckNAlong
      nLocalY = deckNY
      nLocalAcross = 0
      hasDeckContact = true
    } else {
      const distSq = dAlong * dAlong + dY * dY + dAcross * dAcross
      if (distSq < radiusSq && distSq > 1e-10) {
        const dist = Math.sqrt(distSq)
        nLocalAlong = dAlong / dist
        nLocalY = dY / dist
        nLocalAcross = dAcross / dist
        const push = radius - dist
        b.x += (ramp.dirX * nLocalAlong - ramp.dirZ * nLocalAcross) * push
        b.z += (ramp.dirZ * nLocalAlong + ramp.dirX * nLocalAcross) * push
        b.y += nLocalY * push
        hasDeckContact = true
      } else if (distSq <= 1e-10) {
        b.x += ramp.dirX * deckNAlong * radius
        b.z += ramp.dirZ * deckNAlong * radius
        b.y += deckNY * radius
        nLocalAlong = deckNAlong
        nLocalY = deckNY
        nLocalAcross = 0
        hasDeckContact = true
      }
    }

    if (hasDeckContact) {
      const rawNx = ramp.dirX * nLocalAlong - ramp.dirZ * nLocalAcross - RAMP_FLOOR_SCRATCH.dhdx * nLocalY
      const rawNy = nLocalY
      const rawNz = ramp.dirZ * nLocalAlong + ramp.dirX * nLocalAcross - RAMP_FLOOR_SCRATCH.dhdz * nLocalY
      const invN = 1 / Math.sqrt(rawNx * rawNx + rawNy * rawNy + rawNz * rawNz)
      const nx = rawNx * invN
      const ny = rawNy * invN
      const nz = rawNz * invN

      RAMP_CONTACT_SCRATCH.hasContact[bodyIdx] = true
      RAMP_CONTACT_SCRATCH.nx[bodyIdx] = nx
      RAMP_CONTACT_SCRATCH.ny[bodyIdx] = ny
      RAMP_CONTACT_SCRATCH.nz[bodyIdx] = nz

      const vDotN = b.vx * nx + b.vy * ny + b.vz * nz
      if (vDotN < 0) {
        const bounceScale = vDotN < -2.4 ? 1.25 : 1.0
        b.vx -= bounceScale * vDotN * nx
        b.vy -= bounceScale * vDotN * ny
        b.vz -= bounceScale * vDotN * nz
      }

      // Ramp-mounted accelerator strip drives marbles up the deck slope
      if (applyBoost && nLocalY > 0.35 && Math.abs(across) <= halfW + radius * 0.35 && along <= halfLen) {
        const vHorizAlong = b.vx * ramp.dirX + b.vz * ramp.dirZ
        const rampAccel = ramp.boostAccel ?? 64
        const rampTarget = ramp.targetSpeed ?? 13.5
        if (vHorizAlong >= -0.4 && vHorizAlong < rampTarget) {
          const stepDv = Math.min(rampAccel * dt, rampTarget - vHorizAlong)
          b.vx += ramp.dirX * stepDv
          b.vz += ramp.dirZ * stepDv
          const combinedDhDx = RAMP_FLOOR_SCRATCH.dhdx + ramp.dirX * mStar
          const combinedDhDz = RAMP_FLOOR_SCRATCH.dhdz + ramp.dirZ * mStar
          const surfaceClimbVy = b.vx * combinedDhDx + b.vz * combinedDhDz
          b.vy = Math.max(b.vy, surfaceClimbVy)
        }
      }
    }
  }
}
