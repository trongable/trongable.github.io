export type CameraFocusPreset = 'full' | 'face' | 'torso' | 'bottoms' | 'feet' | 'wings'

export const CAMERA_PRESETS: Record<
  CameraFocusPreset,
  { pos: readonly [number, number, number]; target: readonly [number, number, number] }
> = {
  full: { pos: [0.55, 0.25, 2.35], target: [0, 0.0, 0] },
  face: { pos: [0, 0.44, 1.45], target: [0, 0.4, 0] },
  torso: { pos: [0.35, 0.16, 1.45], target: [0, 0.06, 0] },
  bottoms: { pos: [0.35, -0.22, 1.5], target: [0, -0.32, 0] },
  feet: { pos: [0.35, -0.36, 1.35], target: [0, -0.58, 0] },
  wings: { pos: [1.25, 0.25, -1.45], target: [0, 0.08, 0] },
}

const PORTRAIT_SCALE_CAP = 1.65
const PORTRAIT_TARGET_ASPECT = 1.05
const MIN_PORTRAIT_ASPECT = 0.45

/**
 * Vertical soft camera floor bounds anchored just above `STUDIO_FLOOR_Y` (-0.752).
 */
export const CAMERA_HARD_FLOOR_Y = -0.712
export const CAMERA_SOFT_FLOOR_Y = -0.632
export const CAMERA_FLOOR_CUSHION_Y = -0.452

/**
 * Smoothly prevents the camera from dipping below the studio shadow floor.
 * Returns the clamped/damped Y coordinate and whether further settling frames
 * should be requested via `invalidate()`.
 */
export function applySoftCameraFloor(
  currentY: number,
  delta: number
): { y: number; isSettling: boolean } {
  if (currentY >= CAMERA_FLOOR_CUSHION_Y) {
    return { y: currentY, isSettling: false }
  }

  const clampedDelta = Math.min(Math.max(delta, 0), 0.1)
  if (currentY < CAMERA_SOFT_FLOOR_Y) {
    const hardY = Math.max(CAMERA_HARD_FLOOR_Y, currentY)
    const alpha = 1 - Math.exp(-10 * clampedDelta)
    const nextY = hardY + (CAMERA_SOFT_FLOOR_Y - hardY) * alpha
    if (Math.abs(CAMERA_SOFT_FLOOR_Y - nextY) < 0.002) {
      return { y: CAMERA_SOFT_FLOOR_Y, isSettling: false }
    }
    return { y: nextY, isSettling: true }
  }

  return { y: currentY, isSettling: false }
}

const TWO_PI = Math.PI * 2

/**
 * Interpolates between two angles (in radians) along the shortest circular arc.
 */
export function lerpAngleShortest(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % TWO_PI) - Math.PI
  if (diff < -Math.PI) diff += TWO_PI
  return current + diff * alpha
}

/**
 * Computes portrait framing scale multiplier for narrow viewports.
 */
export function computePortraitScale(aspect: number): number {
  return aspect < 1
    ? Math.min(PORTRAIT_SCALE_CAP, PORTRAIT_TARGET_ASPECT / Math.max(aspect, MIN_PORTRAIT_ASPECT))
    : 1
}

/**
 * Computes horizontal basis vectors `(dirX, dirZ)` and viewer-right `(rightX, rightZ)`
 * in the XZ plane for camera-linked studio lighting. Zero allocations.
 */
export function computeCameraHorizontalBasis(
  camX: number,
  camZ: number,
  targetX: number,
  targetZ: number,
  out: { dirX: number; dirZ: number; rightX: number; rightZ: number }
): void {
  let dx = camX - targetX
  let dz = camZ - targetZ
  const len = Math.hypot(dx, dz)
  if (len > 1e-4) {
    dx /= len
    dz /= len
  } else {
    dx = 0
    dz = 1
  }
  out.dirX = dx
  out.dirZ = dz
  // World up (0, 1, 0) × dirXZ = (dz, 0, -dx) -> viewer's right
  out.rightX = dz
  out.rightZ = -dx
}

const LIGHT_RIG_RADIUS = 5.7
const DEG_TO_RAD = Math.PI / 180

export interface StudioLightPositions {
  keyX: number
  keyY: number
  keyZ: number
  rimX: number
  rimY: number
  rimZ: number
}

/**
 * Computes key and opposite rim directional light coordinates from spherical
 * azimuth/elevation angles around the orbit target. Zero allocations.
 */
export function computeStudioLightPositions(
  azimuthDeg: number,
  elevationDeg: number,
  followCamera: boolean,
  basis: { dirX: number; dirZ: number; rightX: number; rightZ: number },
  targetX: number,
  targetY: number,
  targetZ: number,
  out: StudioLightPositions
): void {
  const azRad = azimuthDeg * DEG_TO_RAD
  const elRad = elevationDeg * DEG_TO_RAD
  const horizR = LIGHT_RIG_RADIUS * Math.cos(elRad)
  const localForward = horizR * Math.cos(azRad)
  const localRight = horizR * Math.sin(azRad)
  const localY = LIGHT_RIG_RADIUS * Math.sin(elRad)

  let offsetX: number
  let offsetZ: number
  if (followCamera) {
    offsetX = basis.dirX * localForward + basis.rightX * localRight
    offsetZ = basis.dirZ * localForward + basis.rightZ * localRight
  } else {
    offsetX = localRight
    offsetZ = localForward
  }

  out.keyX = targetX + offsetX
  out.keyY = targetY + localY
  out.keyZ = targetZ + offsetZ
  out.rimX = targetX - offsetX * 0.8
  out.rimY = targetY + Math.max(0.8, localY * 0.4)
  out.rimZ = targetZ - offsetZ * 0.8
}
