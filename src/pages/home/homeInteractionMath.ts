/**
 * Pure trackball spin delta and pinch-zoom scaling helpers for `useHomeInteraction`.
 */

export const HOME_ZOOM_MIN = 0.55
export const HOME_ZOOM_MAX = 2.2

export function clampHomeZoom(scale: number): number {
  return Math.max(HOME_ZOOM_MIN, Math.min(HOME_ZOOM_MAX, scale))
}

export function computeTrackballMinDim(width: number, height: number): number {
  return Math.max(320, Math.min(width, height))
}

export function computeSpinAngleDelta(deltaPx: number, minDim: number): number {
  return (deltaPx / minDim) * Math.PI * 1.4
}

export function computeWheelZoomScale(currentScale: number, dy: number): number {
  return clampHomeZoom(currentScale * Math.exp(-dy * 0.004))
}

export function clampInertialWheelVelocity(deltaAngle: number, dt: number): number {
  const clampedDt = Math.min(Math.max(dt, 0.016), 0.1)
  return Math.max(-6, Math.min(6, (deltaAngle / clampedDt) * 0.35))
}
