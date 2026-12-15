/**
 * Shared physics data structures, step configuration, and wake primitive used by
 * the marble physics orchestrator and zero-allocation force/collision/roll solvers.
 */
import type { FloorLensMode } from '@/features/marbles/data/marblesTunerConfig'
import type { AcceleratorPadSpec, RampSpec } from '@/features/marbles/math/marbleSkateparkTypes'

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

export interface RampContactBuffer {
  nx: number[]
  ny: number[]
  nz: number[]
  hasContact: boolean[]
}

/** Wakes a sleeping marble body in place. */
export function wakeMarbleBody(body: MarbleBodyState): void {
  body.isSleeping = false
  body.sleepTimer = 0
}
