/**
 * Pure glitch indexing helpers and zero-alloc telemetry copy utilities for `MarbleCascade`.
 */

export interface MarbleBodyPose {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  qx: number
  qy: number
  qz: number
  qw: number
  rotX: number
  rotY: number
  rotZ: number
  radius: number
}

export interface MutablePovTelemetry {
  index: number | null
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  radius: number
}

/**
 * Copies a marble body's live position, velocity, and radius into the shared POV telemetry bag.
 */
export function writePovTelemetry(
  telemetry: MutablePovTelemetry,
  index: number,
  body: Pick<MarbleBodyPose, 'x' | 'y' | 'z' | 'vx' | 'vy' | 'vz' | 'radius'>
): void {
  telemetry.index = index
  telemetry.x = body.x
  telemetry.y = body.y
  telemetry.z = body.z
  telemetry.vx = body.vx
  telemetry.vy = body.vy
  telemetry.vz = body.vz
  telemetry.radius = body.radius
}

/**
 * Advances a marble's glitch texture-swap index circularly, skipping `ownIndex`.
 */
export function pickNextSwapSpecIndex(
  currentSwapIdx: number,
  ownIndex: number,
  specCount: number
): number {
  if (specCount <= 1) return ownIndex
  let nextIdx = (currentSwapIdx + 1) % specCount
  if (nextIdx === ownIndex) {
    nextIdx = (nextIdx + 1) % specCount
  }
  return nextIdx
}
