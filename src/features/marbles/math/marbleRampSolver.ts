/**
 * Pure in-place closed-wedge skatepark ramp collision and deck-boost solver
 * relative to the curved Gaussian floor heightfield. Zero per-frame allocations.
 */
import type {
  MarbleBodyState,
  RampContactBuffer,
  ResolvedStepConfig,
} from '@/features/marbles/math/marblePhysicsTypes'
import {
  RampSpec,
  evaluateRampHeight,
  evaluateRampSlope,
} from '@/features/marbles/math/marbleSkateparkTypes'
import {
  FloorSurfaceSample,
  evaluateFloorSurfaceAt,
} from '@/features/marbles/math/marbleFloorSurface'

const RAMP_FLOOR_SCRATCH: FloorSurfaceSample = {
  y: 0,
  dhdx: 0,
  dhdz: 0,
  nx: 0,
  ny: 1,
  nz: 0,
  gaussian: 0,
}

function resolveRampBackWall(
  b: MarbleBodyState,
  ramp: RampSpec,
  along: number,
  across: number,
  prevAlong: number,
  yRel: number,
  halfLen: number,
  halfW: number,
  radius: number,
  signedDeckDist: number,
  penDeck: number,
  penSide: number
): boolean {
  const penBack = halfLen + radius - along
  const approachingBack =
    along > halfLen ||
    (prevAlong >= halfLen - 0.02 && yRel < ramp.height - 0.02) ||
    (signedDeckDist < 0 &&
      penBack > 0 &&
      penBack <= penDeck &&
      penBack <= penSide &&
      yRel < ramp.height - 0.02)

  if (!(approachingBack && yRel < ramp.height - 0.01 && Math.abs(across) < halfW + radius)) {
    return false
  }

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
    return true
  }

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
  return true
}

function resolveRampSideWall(
  b: MarbleBodyState,
  ramp: RampSpec,
  along: number,
  across: number,
  prevAcross: number,
  yRel: number,
  halfLen: number,
  halfW: number,
  radius: number,
  wallTopH: number,
  signedDeckDist: number,
  penDeck: number,
  penSide: number
): boolean {
  const approachingSide =
    Math.abs(across) > halfW ||
    (Math.abs(prevAcross) >= halfW - 0.02 && yRel < wallTopH - 0.02) ||
    (signedDeckDist < 0 && penSide > 0 && penSide < penDeck && yRel < wallTopH - 0.04)

  if (
    !(approachingSide && yRel < wallTopH - 0.01 && along >= -halfLen - radius * 0.5 && along <= halfLen)
  ) {
    return false
  }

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
  return true
}

function resolveRampDeckAndBoost(
  b: MarbleBodyState,
  bodyIdx: number,
  dt: number,
  ramp: RampSpec,
  along: number,
  across: number,
  yRel: number,
  halfLen: number,
  halfW: number,
  radius: number,
  s: number,
  mStar: number,
  hStar: number,
  deckNAlong: number,
  deckNY: number,
  signedDeckDist: number,
  applyBoost: boolean,
  rampContact: RampContactBuffer
): void {
  const radiusSq = radius * radius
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

  if (!hasDeckContact) return

  const rawNx =
    ramp.dirX * nLocalAlong - ramp.dirZ * nLocalAcross - RAMP_FLOOR_SCRATCH.dhdx * nLocalY
  const rawNy = nLocalY
  const rawNz =
    ramp.dirZ * nLocalAlong + ramp.dirX * nLocalAcross - RAMP_FLOOR_SCRATCH.dhdz * nLocalY
  const invN = 1 / Math.sqrt(rawNx * rawNx + rawNy * rawNy + rawNz * rawNz)
  const nx = rawNx * invN
  const ny = rawNy * invN
  const nz = rawNz * invN

  rampContact.hasContact[bodyIdx] = true
  rampContact.nx[bodyIdx] = nx
  rampContact.ny[bodyIdx] = ny
  rampContact.nz[bodyIdx] = nz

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
  rampContact: RampContactBuffer,
  applyBoost: boolean = true
): void {
  if (applyBoost) {
    rampContact.hasContact[bodyIdx] = false
  }
  evaluateFloorSurfaceAt(b.x, b.z, cfg, RAMP_FLOOR_SCRATCH)
  const localFloorY = RAMP_FLOOR_SCRATCH.y
  const radius = b.radius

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
    const penSide = halfW + radius - Math.abs(across)

    if (
      resolveRampBackWall(
        b,
        ramp,
        along,
        across,
        prevAlong,
        yRel,
        halfLen,
        halfW,
        radius,
        signedDeckDist,
        penDeck,
        penSide
      )
    ) {
      continue
    }

    if (
      resolveRampSideWall(
        b,
        ramp,
        along,
        across,
        prevAcross,
        yRel,
        halfLen,
        halfW,
        radius,
        wallTopH,
        signedDeckDist,
        penDeck,
        penSide
      )
    ) {
      continue
    }

    resolveRampDeckAndBoost(
      b,
      bodyIdx,
      dt,
      ramp,
      along,
      across,
      yRel,
      halfLen,
      halfW,
      radius,
      s,
      mStar,
      hStar,
      deckNAlong,
      deckNY,
      signedDeckDist,
      applyBoost,
      rampContact
    )
  }
}
