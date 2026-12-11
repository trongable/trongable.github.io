/**
 * Marble rigid-body physics orchestrator, state initialization, and public constants.
 * Delegates skatepark/force resolution and collision/roll solving to pure zero-alloc solvers.
 */
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import type { FloorLensMode } from '@/features/marbles/data/marblesTunerConfig'
import {
  AcceleratorPadSpec,
  RampSpec,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
} from '@/features/marbles/math/marbleSkatepark'
import {
  DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH,
  SphereFloorContact,
  computeEffectiveFloorAmplitude,
  evaluateSphereFloorContact,
  resolveFloorLensSign,
} from '@/features/marbles/math/marbleFloorSurface'
import {
  RAMP_CONTACT_SCRATCH,
  applyAcceleratorPads,
  applyCursorGravityWell,
  resolveFloorContactAndDrive,
  resolveRampSurfaceAndWalls,
  wakeMarbleBody,
} from '@/features/marbles/math/marbleSkateparkSolver'
import {
  clampBodyToBounds,
  coupleMarbleRolls,
  resolveSpherePair,
  updateSleepLatch,
} from '@/features/marbles/math/marbleCollisionSolver'

export const MARBLE_FLOOR_Y = -1.75
export const MARBLE_GRAVITY = -9.8
export const MARBLE_FRONT_STOP_Z = 2.60
export const MARBLE_BACK_STOP_Z = -9.5
export const MARBLE_PILE_START_Z = 0.15
export const MARBLE_LANE_HALF_WIDTH = 4.2
export const MARBLE_PILE_HALF_WIDTH = 2.9

export interface MarbleBodyState {
  id: string
  x: number
  y: number
  z: number
  prevX: number
  prevY: number
  prevZ: number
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
  qx: number
  qy: number
  qz: number
  qw: number
  spinX: number
  spinZ: number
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
  floorLensMode?: FloorLensMode
  floorLensStrength?: number
  floorLensIntensity?: number
  floorLensSign?: number // -1 concave dip, +1 convex hill, 0 off
  mayhemMode?: boolean
  ramps?: RampSpec[]
  acceleratorPads?: AcceleratorPadSpec[]
}

export interface ResolvedStepConfig {
  floorY: number
  laneHalfWidth: number
  pileHalfWidth: number
  gravity: number
  restitutionRatio: number
  pileStartZ: number
  tiltAccelX: number
  tiltAccelZ: number
  shakeImpulseY: number
  hasActiveTilt: boolean
  cursorWorldX: number
  cursorWorldZ: number
  gravityWellStrength: number
  gravityWellRadius: number
  gravityWellSign: number
  hasActiveWell: boolean
  floorLensAmp: number
  hasActiveFloorLens: boolean
  mayhemMode: boolean
  effectiveFrontStopZ: number
  effectiveBackStopZ: number
  ramps: RampSpec[] | undefined
  acceleratorPads: AcceleratorPadSpec[] | undefined
}

const STEP_CFG: ResolvedStepConfig = {
  floorY: MARBLE_FLOOR_Y,
  laneHalfWidth: MARBLE_LANE_HALF_WIDTH,
  pileHalfWidth: MARBLE_PILE_HALF_WIDTH,
  gravity: MARBLE_GRAVITY,
  restitutionRatio: 1,
  pileStartZ: MARBLE_PILE_START_Z,
  tiltAccelX: 0,
  tiltAccelZ: 0,
  shakeImpulseY: 0,
  hasActiveTilt: false,
  cursorWorldX: 0,
  cursorWorldZ: 0,
  gravityWellStrength: 0,
  gravityWellRadius: 2.8,
  gravityWellSign: -1,
  hasActiveWell: false,
  floorLensAmp: 0,
  hasActiveFloorLens: false,
  mayhemMode: false,
  effectiveFrontStopZ: MARBLE_FRONT_STOP_Z,
  effectiveBackStopZ: MARBLE_BACK_STOP_Z,
  ramps: undefined,
  acceleratorPads: undefined,
}

const SURFACE_CONTACT_SCRATCH: SphereFloorContact = {
  minY: MARBLE_FLOOR_Y,
  nx: 0,
  ny: 1,
  nz: 0,
  gaussian: 0,
}

/**
 * Creates pre-allocated mutable physics state records for the unique set of marbles.
 * Each marble drops once; no additional marbles are spawned afterward.
 */
export function createMarbleStates(
  specs: MarbleSpec[],
  laneHalfWidth: number = MARBLE_LANE_HALF_WIDTH
): MarbleBodyState[] {
  const laneScale = Math.min(1, Math.max(0.45, laneHalfWidth / MARBLE_LANE_HALF_WIDTH))
  return specs.map((spec) => {
    const x = spec.spawnX * laneScale
    const vx = spec.lateralDrift * 0.45
    const halfYaw = spec.swirlPhase * 0.5

    return {
      id: spec.id,
      x,
      y: spec.spawnY,
      z: spec.spawnZ,
      prevX: x,
      prevY: spec.spawnY,
      prevZ: spec.spawnZ,
      vx,
      vy: 0,
      vz: spec.forwardSpeed,
      radius: spec.radius,
      restitution: spec.restitution,
      forwardSpeed: spec.forwardSpeed,
      lateralDrift: spec.lateralDrift,
      rotX: 0,
      rotY: spec.swirlPhase,
      rotZ: 0,
      qx: 0,
      qy: Math.sin(halfYaw),
      qz: 0,
      qw: Math.cos(halfYaw),
      spinX: spec.forwardSpeed / Math.max(0.05, spec.radius),
      spinZ: -vx / Math.max(0.05, spec.radius),
      hasJoinedPile: false,
      isSleeping: false,
      sleepTimer: 0,
    }
  })
}

/**
 * Wakes every marble and imparts an immediate skatepark kick so settled piles
 * scatter cleanly into perpetual ramp-and-pad mayhem.
 */
export function kickMarblesForMayhem(bodies: MarbleBodyState[]): void {
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]
    wakeMarbleBody(b)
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

  wakeMarbleBody(b)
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

function populateStepConfig(
  floorYOrOptions: number | MarblePhysicsOptions,
  laneHalfWidthArg: number
): ResolvedStepConfig {
  const opts = typeof floorYOrOptions === 'object' ? floorYOrOptions : undefined
  const floorY =
    opts?.floorY ?? (typeof floorYOrOptions === 'number' ? floorYOrOptions : MARBLE_FLOOR_Y)
  const laneHalfWidth = opts?.laneHalfWidth ?? laneHalfWidthArg
  const frontStopZ = opts?.pileStopZ ?? MARBLE_FRONT_STOP_Z
  const tiltAccelX = opts?.tiltAccelX ?? 0
  const tiltAccelZ = opts?.tiltAccelZ ?? 0
  const cursorActive = opts?.cursorActive ?? false
  const gravityWellStrength = opts?.gravityWellStrength ?? 0
  const mayhemMode = opts?.mayhemMode ?? false

  STEP_CFG.floorY = floorY
  STEP_CFG.laneHalfWidth = laneHalfWidth
  STEP_CFG.pileHalfWidth = Math.min(MARBLE_PILE_HALF_WIDTH, Math.max(0.85, laneHalfWidth * 0.88))
  STEP_CFG.gravity = -Math.abs(opts?.gravity ?? Math.abs(MARBLE_GRAVITY))
  STEP_CFG.restitutionRatio = (opts?.restitutionScale ?? 0.5) / 0.5
  STEP_CFG.pileStartZ = Math.min(MARBLE_PILE_START_Z, frontStopZ - 0.9)
  STEP_CFG.tiltAccelX = tiltAccelX
  STEP_CFG.tiltAccelZ = tiltAccelZ
  STEP_CFG.shakeImpulseY = opts?.shakeImpulseY ?? 0
  STEP_CFG.hasActiveTilt = Math.abs(tiltAccelX) > 0.25 || Math.abs(tiltAccelZ) > 0.25
  STEP_CFG.cursorWorldX = opts?.cursorWorldX ?? 0
  STEP_CFG.cursorWorldZ = opts?.cursorWorldZ ?? 0
  STEP_CFG.gravityWellStrength = gravityWellStrength
  STEP_CFG.gravityWellRadius = Math.max(0.5, opts?.gravityWellRadius ?? 2.8)
  STEP_CFG.gravityWellSign = opts?.gravityWellSign ?? -1
  STEP_CFG.hasActiveWell = cursorActive && gravityWellStrength > 0.01

  const lensSign =
    opts?.floorLensSign !== undefined
      ? opts.floorLensSign
      : opts?.floorLensMode !== undefined
        ? resolveFloorLensSign(opts.floorLensMode)
        : opts?.gravityWellSign !== undefined
          ? -Math.sign(opts.gravityWellSign)
          : 0
  const rawLensStrength = opts?.floorLensStrength ?? 0
  const lensIntensity = opts?.floorLensIntensity ?? (cursorActive ? 1 : 0)
  const effectiveWellStrength =
    opts?.gravityWellStrength !== undefined
      ? gravityWellStrength
      : DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH
  const floorLensAmp =
    computeEffectiveFloorAmplitude(rawLensStrength, effectiveWellStrength) *
    lensIntensity *
    lensSign
  STEP_CFG.floorLensAmp = floorLensAmp
  STEP_CFG.hasActiveFloorLens = Math.abs(floorLensAmp) > 1e-6

  STEP_CFG.mayhemMode = mayhemMode
  STEP_CFG.effectiveFrontStopZ = mayhemMode ? SKATEPARK_ARENA_MAX_Z : frontStopZ
  STEP_CFG.effectiveBackStopZ = mayhemMode ? SKATEPARK_ARENA_MIN_Z : MARBLE_BACK_STOP_Z
  STEP_CFG.ramps = opts?.ramps
  STEP_CFG.acceleratorPads = opts?.acceleratorPads

  return STEP_CFG
}

/**
 * Steps all marble bodies in place (zero heap allocations):
 * drops each unique marble once under gravity, rolls into the foreground pile,
 * couples exact no-slip quaternion rotation across all speeds,
 * latches `hasJoinedPile` on pile entry or pile collision so back rows stop churning,
 * and sleeps settled marbles (`isSleeping = true`) for zero frame-to-frame jitter.
 */
export function stepMarblePhysics(
  bodies: MarbleBodyState[],
  delta: number,
  floorYOrOptions: number | MarblePhysicsOptions = MARBLE_FLOOR_Y,
  laneHalfWidthArg: number = MARBLE_LANE_HALF_WIDTH
): void {
  const dt = Math.min(Math.max(delta, 0), 0.05)
  if (dt <= 0) return

  const cfg = populateStepConfig(floorYOrOptions, laneHalfWidthArg)
  const len = bodies.length
  const substeps = cfg.mayhemMode && dt > 0.01 ? 2 : 1
  const subDt = dt / substeps

  let anyAwake = false
  for (let sub = 0; sub < substeps; sub++) {
    anyAwake = false
    for (let i = 0; i < len; i++) {
      const b = bodies[i]

      if (cfg.mayhemMode) {
        wakeMarbleBody(b)
      }

      if (sub === 0) {
        if (cfg.shakeImpulseY > 0.01) {
          wakeMarbleBody(b)
          if (b.y <= cfg.floorY + b.radius + 0.15) {
            b.vy += cfg.shakeImpulseY * (0.85 + 0.25 * (i % 3))
          }
        } else if (cfg.hasActiveTilt) {
          wakeMarbleBody(b)
        }
      }

      if (cfg.hasActiveWell) {
        applyCursorGravityWell(b, subDt, cfg)
      }

      if (b.isSleeping) {
        if (cfg.hasActiveFloorLens) {
          evaluateSphereFloorContact(b.x, b.z, b.radius, cfg, SURFACE_CONTACT_SCRATCH)
          if (
            Math.abs(b.y - SURFACE_CONTACT_SCRATCH.minY) > 0.002 ||
            SURFACE_CONTACT_SCRATCH.gaussian > 0.02
          ) {
            wakeMarbleBody(b)
          }
        } else if (b.y < cfg.floorY + b.radius - 0.002) {
          wakeMarbleBody(b)
        }
      }

      if (b.isSleeping) continue
      anyAwake = true

      b.prevX = b.x
      b.prevY = b.y
      b.prevZ = b.z

      b.vy += cfg.gravity * subDt
      if (cfg.hasActiveTilt) {
        b.vx += cfg.tiltAccelX * subDt
        b.vz += cfg.tiltAccelZ * subDt
      }
      b.x += b.vx * subDt
      b.y += b.vy * subDt
      b.z += b.vz * subDt

      const pileBackZ = cfg.pileStartZ - Math.max(1.8, 4.4 - cfg.pileHalfWidth * 0.75)
      if (b.z >= cfg.pileStartZ) {
        b.hasJoinedPile = true
      } else if (b.z < pileBackZ) {
        b.hasJoinedPile = false
      }

      evaluateSphereFloorContact(b.x, b.z, b.radius, cfg, SURFACE_CONTACT_SCRATCH)
      if (b.y <= SURFACE_CONTACT_SCRATCH.minY) {
        resolveFloorContactAndDrive(
          b,
          subDt,
          SURFACE_CONTACT_SCRATCH.minY,
          SURFACE_CONTACT_SCRATCH.nx,
          SURFACE_CONTACT_SCRATCH.ny,
          SURFACE_CONTACT_SCRATCH.nz,
          cfg
        )
      }

      if (cfg.mayhemMode && cfg.acceleratorPads && b.y <= SURFACE_CONTACT_SCRATCH.minY + 0.18) {
        applyAcceleratorPads(b, subDt, cfg.acceleratorPads)
      }

      if (cfg.mayhemMode && cfg.ramps && cfg.ramps.length > 0) {
        resolveRampSurfaceAndWalls(b, i, subDt, cfg, cfg.ramps, true)
      } else {
        RAMP_CONTACT_SCRATCH.hasContact[i] = false
      }

      clampBodyToBounds(b, cfg)
    }

    if (!anyAwake) continue

    // Multi-pass sphere-sphere collision resolution with sleeping-body stabilization
    const iterations = 4
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < len; i++) {
        const a = bodies[i]
        for (let j = i + 1; j < len; j++) {
          const b = bodies[j]
          if (!a.isSleeping || !b.isSleeping) {
            resolveSpherePair(a, b, iter, cfg)
          }
        }
      }
    }

    // Re-enforce solid ramp surfaces/walls & arena bounds after pairwise impulses
    if (cfg.mayhemMode && cfg.ramps && cfg.ramps.length > 0) {
      for (let i = 0; i < len; i++) {
        resolveRampSurfaceAndWalls(bodies[i], i, subDt, cfg, cfg.ramps, false)
        clampBodyToBounds(bodies[i], cfg)
      }
    }

    // Exact world-axis quaternion rolling from net displacement (zero slow-speed deadzone)
    coupleMarbleRolls(bodies, subDt, cfg)
  }

  // Sleep latch: once a marble in the pile stays calm for SLEEP_SETTLE_SECONDS, lock it still
  if (anyAwake && !cfg.hasActiveTilt && !cfg.mayhemMode) {
    updateSleepLatch(bodies, dt, cfg)
  }
}
