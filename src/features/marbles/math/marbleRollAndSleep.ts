/**
 * Pure in-place quaternion roll coupling and calm-pile sleep-latch solvers
 * for marble bodies. Zero per-frame allocations.
 */
import type {
  MarbleBodyState,
  RampContactBuffer,
  ResolvedStepConfig,
} from '@/features/marbles/math/marblePhysicsTypes'
import {
  SphereFloorContact,
  evaluateSphereFloorContact,
} from '@/features/marbles/math/marbleFloorSurface'

const SLEEP_SETTLE_SECONDS = 0.35
const WELL_PINNED_SETTLE_SECONDS = 0.5
const CALM_HORIZ_SPEED_THRESHOLD = 0.045
const CALM_VERT_SPEED_THRESHOLD = 0.12
const WELL_PINNED_SPEED_THRESHOLD = 0.025
const WELL_INFLUENCE_GAUSSIAN_THRESHOLD = 0.03

const CONTACT_NORMAL_SCRATCH = { x: 0, y: 1, z: 0 }
const ROLL_FLOOR_SCRATCH: SphereFloorContact = { minY: 0, nx: 0, ny: 1, nz: 0, gaussian: 0 }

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
  cfg: ResolvedStepConfig,
  rampContact: RampContactBuffer
): void {
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]
    if (b.isSleeping) continue

    const invRadius = 1 / Math.max(0.05, b.radius)
    let onFloor = false
    let onRamp = false
    if (cfg.mayhemMode && rampContact.hasContact[i]) {
      onRamp = true
      CONTACT_NORMAL_SCRATCH.x = rampContact.nx[i]
      CONTACT_NORMAL_SCRATCH.y = rampContact.ny[i]
      CONTACT_NORMAL_SCRATCH.z = rampContact.nz[i]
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
