import { MARBLE_LANE_HALF_WIDTH } from '@/features/marbles/math/marblePhysics'

export const MARBLES_CAMERA_FOV = 46
export const MARBLES_NORMAL_CAM_COORDS: readonly [number, number, number] = [0, 0.9, 8.4]

const REF_VIEWPORT_HEIGHT =
  2 * Math.tan((MARBLES_CAMERA_FOV * Math.PI) / 360) * MARBLES_NORMAL_CAM_COORDS[2]

export type MachinimaTapZone = 'prev' | 'center' | 'next'

/**
 * Computes responsive marble lane half-width: tightens on mobile portrait screens so
 * cascades fit inside the narrow horizontal viewport frustum while preserving desktop bounds.
 */
export function computeResponsiveLaneHalfWidth(cssWidth: number, cssHeight: number): number {
  const aspect = cssWidth / Math.max(1, cssHeight)
  const refViewportWidth = REF_VIEWPORT_HEIGHT * aspect
  const isMobilePortrait = cssWidth < 640 && cssHeight >= cssWidth
  return isMobilePortrait ? Math.max(1.35, refViewportWidth * 0.46) : MARBLE_LANE_HALF_WIDTH
}

/**
 * Classifies a normalized `[0, 1]` horizontal container tap position during Machinima mode.
 */
export function classifyMachinimaTapZone(relX: number): MachinimaTapZone {
  if (relX < 0.33) return 'prev'
  if (relX > 0.67) return 'next'
  return 'center'
}
