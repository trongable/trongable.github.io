import type { AboutMarbleSpec } from '@/features/about/data/aboutData'
import {
  AcceleratorPadSpec,
  evaluateRampHeight,
  evaluateRampSlope,
  RampSpec,
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
  SKATEPARK_CENTER_X,
  SKATEPARK_CENTER_Z,
} from '@/features/about/math/marbleSkatepark'

export const ABOUT_FLOOR_Y = -1.75
export const MARBLE_GRAVITY = -9.8
export const MARBLE_FRONT_STOP_Z = 2.28
export const MARBLE_BACK_STOP_Z = -6.5
export const MARBLE_PILE_START_Z = 1.15
export const MARBLE_LANE_HALF_WIDTH = 2.6
export const MARBLE_PILE_HALF_WIDTH = 1.65
const FLOOR_BOUNCE_THRESHOLD = 0.55
const SPHERE_RESTITUTION_THRESHOLD = 0.75
const SLEEP_SETTLE_SECONDS = 0.35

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
  hasJoinedPile: boolean
  isSleeping: boolean
  sleepTimer: number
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
  cursorWorldX?: number
  cursorWorldZ?: number
  cursorActive?: boolean
  gravityWellStrength?: number
  gravityWellRadius?: number
  gravityWellSign?: number // +1 attract (concave), -1 repel (convex)
  mayhemMode?: boolean
  ramps?: RampSpec[]
  acceleratorPads?: AcceleratorPadSpec[]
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
    hasJoinedPile: false,
    isSleeping: false,
    sleepTimer: 0,
  }))
}

function wakeBody(body: MarbleBodyState): void {
  body.isSleeping = false
  body.sleepTimer = 0
}

/**
 * Wakes every marble and imparts an immediate skatepark kick so settled piles
 * scatter cleanly into perpetual ramp-and-pad mayhem.
 */
export function kickMarblesForMayhem(bodies: MarbleBodyState[]): void {
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]
    wakeBody(b)
    b.hasJoinedPile = true
    const angle = (i / Math.max(1, bodies.length)) * Math.PI * 2 + 0.35
    b.vx += Math.cos(angle) * 2.8
    b.vz += Math.sin(angle) * 2.8 - 1.1
    b.vy = Math.max(b.vy, 1.45 + (i % 3) * 0.45)
  }
}

/**
 * Applies a tap/click knock-back impulse away from the camera and slightly upward,
 * waking the marble and allowing collision resolution to knock adjacent marbles.
 */
export function knockMarble(
  bodies: MarbleBodyState[],
  index: number,
  hitPoint?: { x: number; y: number; z: number }
): void {
  const b = bodies[index]
  if (!b) return

  wakeBody(b)
  b.hasJoinedPile = true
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
 * drops each unique marble once under gravity, rolls into the foreground pile,
 * latches `hasJoinedPile` on pile entry or pile collision so back rows stop churning,
 * and sleeps settled marbles (`isSleeping = true`) for zero frame-to-frame jitter.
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

  const cursorWorldX = opts?.cursorWorldX ?? 0
  const cursorWorldZ = opts?.cursorWorldZ ?? 0
  const cursorActive = opts?.cursorActive ?? false
  const gravityWellStrength = opts?.gravityWellStrength ?? 0
  const gravityWellRadius = Math.max(0.5, opts?.gravityWellRadius ?? 2.8)
  const gravityWellSign = opts?.gravityWellSign ?? -1
  const hasActiveWell = cursorActive && gravityWellStrength > 0.01

  const mayhemMode = opts?.mayhemMode ?? false
  const ramps = opts?.ramps
  const acceleratorPads = opts?.acceleratorPads
  const effectiveFrontStopZ = mayhemMode ? SKATEPARK_ARENA_MAX_Z : frontStopZ
  const effectiveBackStopZ = mayhemMode ? SKATEPARK_ARENA_MIN_Z : MARBLE_BACK_STOP_Z

  const dt = Math.min(Math.max(delta, 0), 0.05)
  if (dt <= 0) return

  const len = bodies.length
  const pileHalfWidth = Math.min(MARBLE_PILE_HALF_WIDTH, Math.max(0.85, laneHalfWidth * 0.78))

  for (let i = 0; i < len; i++) {
    const b = bodies[i]

    if (mayhemMode) {
      wakeBody(b)
    }

    if (shakeImpulseY > 0.01) {
      wakeBody(b)
      if (b.y <= floorY + b.radius + 0.15) {
        b.vy += shakeImpulseY * (0.85 + 0.25 * (i % 3))
      }
    } else if (hasActiveTilt) {
      wakeBody(b)
    }

    // Cursor-driven radial gravity well / repulsion field
    if (hasActiveWell) {
      const wdx = cursorWorldX - b.x
      const wdz = cursorWorldZ - b.z
      const wdist = Math.sqrt(wdx * wdx + wdz * wdz)
      if (wdist > 0.05) {
        const gaussian = Math.exp(-(wdist * wdist) / (2 * gravityWellRadius * gravityWellRadius))
        if (b.isSleeping && gaussian > 0.15) {
          wakeBody(b)
        }
        if (!b.isSleeping) {
          const force = gaussian * gravityWellStrength * gravityWellSign
          b.vx += (wdx / wdist) * force * dt
          b.vz += (wdz / wdist) * force * dt
        }
      }
    }

    if (b.isSleeping) continue

    const prevX = b.x
    const prevZ = b.z

    // Gravity and position integration
    b.vy += gravity * dt
    if (hasActiveTilt) {
      b.vx += tiltAccelX * dt
      b.vz += tiltAccelZ * dt
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.z += b.vz * dt

    if (b.z >= pileStartZ) {
      b.hasJoinedPile = true
    }

    // Floor contact & bounce
    const minY = floorY + b.radius
    if (b.y <= minY) {
      b.y = minY
      if (b.vy < -FLOOR_BOUNCE_THRESHOLD) {
        const effectiveRestitution = mayhemMode
          ? Math.min(0.88, Math.max(0.62, b.restitution * restitutionRatio * 1.15))
          : Math.min(0.88, b.restitution * restitutionRatio)
        b.vy = -b.vy * effectiveRestitution
      } else {
        b.vy = 0
      }

      if (mayhemMode) {
        // Low skatepark floor rolling drag so marbles carry speed across pads and ramps
        const parkDamp = Math.exp(-dt * 0.35)
        b.vx *= parkDamp
        b.vz *= parkDamp

        // Gentle anti-stall pull toward the nearest pad (or center square) when moving slowly
        const horizSpeed = Math.hypot(b.vx, b.vz)
        if (horizSpeed < 1.35 && !hasActiveTilt) {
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
      } else if (hasActiveTilt) {
        const tiltDamp = Math.exp(-dt * 1.1)
        b.vx *= tiltDamp
        b.vz *= tiltDamp
      } else if (!b.hasJoinedPile && b.z < pileStartZ) {
        // Drive only marbles that haven't reached the pile yet
        b.vz += (b.forwardSpeed - b.vz) * Math.min(1, dt * 3.0)
        b.vx += (-b.x * 0.42 - b.vx) * Math.min(1, dt * 1.4)
      } else {
        // Normal rolling friction once in or resting against the pile
        const damp = Math.exp(-dt * 3.5)
        b.vx *= damp
        b.vz *= damp
      }
    }

    // Accelerator pads inject strong directional launch speed, immediate entry kick & lane align
    if (mayhemMode && acceleratorPads && b.y <= minY + 0.32) {
      for (let p = 0; p < acceleratorPads.length; p++) {
        const pad = acceleratorPads[p]
        const dx = b.x - pad.x
        const dz = b.z - pad.z
        const along = dx * pad.dirX + dz * pad.dirZ
        const across = -dx * pad.dirZ + dz * pad.dirX
        if (
          Math.abs(along) <= pad.length * 0.5 + b.radius * 0.5 &&
          Math.abs(across) <= pad.width * 0.5 + b.radius * 0.5
        ) {
          const vAlong = b.vx * pad.dirX + b.vz * pad.dirZ
          const vAcross = -b.vx * pad.dirZ + b.vz * pad.dirX

          // Immediate floor boost + strong continuous thrust along pad arrow direction
          const minEntryBoost = Math.max(vAlong, 4.6) - vAlong
          const accelDv =
            vAlong < pad.targetSpeed
              ? Math.min(pad.boostAccel * dt, pad.targetSpeed - vAlong)
              : 0
          const dvAlong = Math.max(minEntryBoost, accelDv)

          // Snap perpendicular velocity strongly toward the pad axis so marbles launch straight
          const perpDamped = vAcross * Math.exp(-dt * 9.0) - across * 4.5 * dt
          const newAlong = vAlong + dvAlong
          b.vx = pad.dirX * newAlong - pad.dirZ * perpDamped
          b.vz = pad.dirZ * newAlong + pad.dirX * perpDamped
        }
      }
    }

    // Curved 3D ramp surface collisions, integrated ramp booster thrust & airborne lip launches
    if (mayhemMode && ramps && ramps.length > 0) {
      for (let rIdx = 0; rIdx < ramps.length; rIdx++) {
        const ramp = ramps[rIdx]
        const dx = b.x - ramp.x
        const dz = b.z - ramp.z
        const halfLen = ramp.length * 0.5
        const along = dx * ramp.dirX + dz * ramp.dirZ
        const across = -dx * ramp.dirZ + dz * ramp.dirX
        const halfW = ramp.width * 0.5 + b.radius * 0.35

        if (Math.abs(across) > halfW) continue

        const u = (along + halfLen) / Math.max(0.2, ramp.length)
        if (u >= -0.02 && u <= 1.02) {
          const clampedU = Math.max(0, Math.min(1, u))
          const rampH = evaluateRampHeight(ramp, clampedU)
          const targetY = floorY + rampH + b.radius

          if (b.y <= targetY + 0.04 && b.y >= floorY + rampH * 0.35) {
            b.y = targetY
            const slope = evaluateRampSlope(ramp, clampedU)
            const invN = 1 / Math.sqrt(slope * slope + 1)
            const nx = -ramp.dirX * slope * invN
            const ny = invN
            const nz = -ramp.dirZ * slope * invN
            const vDotN = b.vx * nx + b.vy * ny + b.vz * nz
            if (vDotN < 0) {
              const bounceScale = vDotN < -2.4 ? 1.25 : 1.0
              b.vx -= bounceScale * vDotN * nx
              b.vy -= bounceScale * vDotN * ny
              b.vz -= bounceScale * vDotN * nz
            }

            // Ramp-mounted accelerator strip drives the marble strongly up the slope
            const vHorizAlong = b.vx * ramp.dirX + b.vz * ramp.dirZ
            const rampAccel = ramp.boostAccel ?? 64
            const rampTarget = ramp.targetSpeed ?? 13.5
            if (vHorizAlong >= -0.4 && vHorizAlong < rampTarget) {
              const stepDv = Math.min(rampAccel * dt, rampTarget - vHorizAlong)
              b.vx += ramp.dirX * stepDv
              b.vz += ramp.dirZ * stepDv
              b.vy = Math.max(b.vy, (vHorizAlong + stepDv) * slope)
            }
          }
        } else if (
          u > 1.02 &&
          along <= halfLen + b.radius + 0.06 &&
          b.y - b.radius < floorY + ramp.height - 0.06
        ) {
          // Bounce cleanly off the vertical back wall of the ramp
          const push = halfLen + b.radius + 0.06 - along
          b.x += ramp.dirX * push
          b.z += ramp.dirZ * push
          const vAlong = b.vx * ramp.dirX + b.vz * ramp.dirZ
          if (vAlong < 0) {
            const vRebound = Math.max(-vAlong * 0.78, 1.4) - vAlong
            b.vx += ramp.dirX * vRebound
            b.vz += ramp.dirZ * vRebound
          }
        }
      }
    }

    // Soft lateral boundary guide (tight pile lane in bio mode, full skatepark arena in mayhem mode)
    const activeHalfW = mayhemMode
      ? SKATEPARK_ARENA_HALF_X
      : b.hasJoinedPile || b.z >= pileStartZ
        ? pileHalfWidth
        : laneHalfWidth
    const maxLaneX = Math.max(0.45, activeHalfW - b.radius)
    if (b.x > maxLaneX) {
      b.x = maxLaneX
      if (mayhemMode) {
        b.vx = -Math.max(Math.abs(b.vx) * 0.78, 0.9)
      } else {
        b.vx = Math.abs(b.vx) > 0.4 ? -Math.abs(b.vx) * 0.35 : 0
      }
    } else if (b.x < -maxLaneX) {
      b.x = -maxLaneX
      if (mayhemMode) {
        b.vx = Math.max(Math.abs(b.vx) * 0.78, 0.9)
      } else {
        b.vx = Math.abs(b.vx) > 0.4 ? Math.abs(b.vx) * 0.35 : 0
      }
    }

    // Front & back barriers keeping marbles inside the mesh floor / skatepark perimeter
    const maxZ = effectiveFrontStopZ - b.radius
    if (b.z > maxZ) {
      b.z = maxZ
      b.hasJoinedPile = true
      if (mayhemMode) {
        b.vz = -Math.max(Math.abs(b.vz) * 0.78, 0.9)
      } else {
        if (b.vz > 0.35) {
          b.vz = -b.vz * 0.22
        } else {
          b.vz = 0
        }
        b.vx *= 0.72
      }
    }

    const minZ = effectiveBackStopZ + b.radius
    if (b.z < minZ) {
      b.z = minZ
      if (mayhemMode) {
        b.vz = Math.max(Math.abs(b.vz) * 0.78, 0.9)
      } else if (b.vz < -0.35) {
        b.vz = Math.abs(b.vz) * 0.3
      } else {
        b.vz = 0
      }
    }

    // Couple actual floor displacement to sphere rolling angles
    const dxMoved = b.x - prevX
    const dzMoved = b.z - prevZ
    if (Math.abs(dxMoved) > 0.0005 || Math.abs(dzMoved) > 0.0005) {
      const invRadius = 1 / Math.max(0.05, b.radius)
      b.rotX += dzMoved * invRadius
      b.rotZ -= dxMoved * invRadius
    }
  }

  // Multi-pass sphere-sphere collision resolution with sleeping-body stabilization
  const iterations = 4
  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < len; i++) {
      const a = bodies[i]
      for (let j = i + 1; j < len; j++) {
        const b = bodies[j]
        if (a.isSleeping && b.isSleeping) continue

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

          // Propagate pile membership backward when colliding with a marble already in the pile
          if (a.hasJoinedPile || b.hasJoinedPile) {
            a.hasJoinedPile = true
            b.hasJoinedPile = true
          }

          // Wake a sleeping neighbor if hit energetically by an awake marble
          const relVx = b.vx - a.vx
          const relVy = b.vy - a.vy
          const relVz = b.vz - a.vz
          const impactSpeed = Math.hypot(relVx, relVy, relVz)
          if (impactSpeed > 0.28) {
            if (a.isSleeping) wakeBody(a)
            if (b.isSleeping) wakeBody(b)
          }

          const massA = a.radius * a.radius * a.radius
          const massB = b.radius * b.radius * b.radius
          const invMassA = a.isSleeping ? 0 : 1 / massA
          const invMassB = b.isSleeping ? 0 : 1 / massB
          const invMassSum = invMassA + invMassB
          if (invMassSum <= 0) continue

          const overlap = minDist - dist
          a.x -= nx * overlap * (invMassA / invMassSum)
          a.y -= ny * overlap * (invMassA / invMassSum)
          a.z -= nz * overlap * (invMassA / invMassSum)
          b.x += nx * overlap * (invMassB / invMassSum)
          b.y += ny * overlap * (invMassB / invMassSum)
          b.z += nz * overlap * (invMassB / invMassSum)

          const minYA = floorY + a.radius
          const minYB = floorY + b.radius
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

          if (iter === 0) {
            const velAlongNormal = relVx * nx + relVy * ny + relVz * nz

            if (velAlongNormal < 0) {
              const isRestingContact = -velAlongNormal <= SPHERE_RESTITUTION_THRESHOLD
              const e = isRestingContact ? 0.0 : 0.42
              const jImpulse = (-(1 + e) * velAlongNormal) / invMassSum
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

              if (isRestingContact) {
                if (!a.isSleeping) {
                  a.vx *= 0.72
                  a.vy *= 0.85
                  a.vz *= 0.72
                }
                if (!b.isSleeping) {
                  b.vx *= 0.72
                  b.vy *= 0.85
                  b.vz *= 0.72
                }
              }

              if (!a.isSleeping && a.y <= minYA + 0.002 && a.vy < 0) a.vy = 0
              if (!b.isSleeping && b.y <= minYB + 0.002 && b.vy < 0) b.vy = 0
            }
          }
        }
      }
    }
  }

  // Sleep latch: once a marble in the pile stays calm for SLEEP_SETTLE_SECONDS, lock it still
  // Disabled in mayhemMode so marbles never rest
  if (!hasActiveTilt && !mayhemMode) {
    for (let i = 0; i < len; i++) {
      const b = bodies[i]
      if (b.isSleeping) continue

      if (b.hasJoinedPile) {
        const horizSpeed = Math.hypot(b.vx, b.vz)
        if (horizSpeed < 0.14 && Math.abs(b.vy) < 0.30) {
          b.vx *= 0.75
          b.vz *= 0.75
          b.sleepTimer += dt
          if (b.sleepTimer >= SLEEP_SETTLE_SECONDS) {
            b.vx = 0
            b.vy = 0
            b.vz = 0
            b.isSleeping = true
          }
        } else {
          b.sleepTimer = 0
        }
      }
    }
  }
}
