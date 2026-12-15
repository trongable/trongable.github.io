import { computeFovMetrics } from '@/features/gallery/data/galleryLayout'

export type ChamberDirectionKey = 'left' | 'right' | 'up' | 'down'

/**
 * Maps Arrow or WASD key identifiers to chamber spherical rotation axes.
 */
export function resolveChamberDirectionKey(key: string): ChamberDirectionKey | null {
  switch (key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left'
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right'
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up'
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down'
    default:
      return null
  }
}

/**
 * Converts pointer pixel displacement `(dx, dy)` into horizontal yaw and vertical pitch radians.
 * Mutates `out` in place (zero allocations).
 */
export function accumulatePointerDragRadians(
  dx: number,
  dy: number,
  viewportW: number,
  viewportH: number,
  sensitivity: number,
  out: { deltaYaw: number; deltaPitch: number }
): void {
  const { fovY, horizontalFov } = computeFovMetrics(viewportW, viewportH)
  out.deltaYaw = -(dx / viewportW) * horizontalFov * sensitivity
  out.deltaPitch = (dy / viewportH) * fovY * sensitivity
}

/**
 * Converts normalized wheel deltas `(dx, dy)` into horizontal yaw and vertical pitch radians.
 * Mutates `out` in place (zero allocations).
 */
export function accumulateWheelPanRadians(
  dx: number,
  dy: number,
  viewportW: number,
  viewportH: number,
  panSensitivity: number,
  out: { deltaYaw: number; deltaPitch: number }
): void {
  const { fovY, horizontalFov } = computeFovMetrics(viewportW, viewportH)
  out.deltaYaw = (dx / viewportW) * horizontalFov * panSensitivity
  out.deltaPitch = -(dy / viewportH) * fovY * panSensitivity
}
