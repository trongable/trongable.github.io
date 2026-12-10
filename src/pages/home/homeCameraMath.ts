import type { CameraElevation } from '@/context/DebugDistanceContext'
import {
  CameraAngles,
  DEFAULT_ELEVATED_DIST,
  DEFAULT_ELEVATED_PITCH,
  DEFAULT_EYE_LEVEL_DIST,
} from '@/features/scene/cameraMath'

export function getElevationDefaults(
  elevation: CameraElevation
): { pitch: number; distance: number } {
  return elevation === 'eye-level'
    ? { pitch: 0, distance: DEFAULT_EYE_LEVEL_DIST }
    : { pitch: DEFAULT_ELEVATED_PITCH, distance: DEFAULT_ELEVATED_DIST }
}

export function parseInitialCameraAngles(
  elevation: CameraElevation,
  queryParams: Record<string, string>
): CameraAngles {
  const defaults = getElevationDefaults(elevation)
  let yaw = 0
  let pitch = defaults.pitch
  let distance = defaults.distance

  if (queryParams.yaw) {
    const parsed = parseFloat(queryParams.yaw)
    if (!Number.isNaN(parsed)) yaw = parsed
  }
  if (queryParams.pitch) {
    const parsed = parseFloat(queryParams.pitch)
    if (!Number.isNaN(parsed)) pitch = parsed
  }
  const rawZoom = queryParams.zoom || queryParams.distance || queryParams.dist_zoom
  if (rawZoom) {
    const parsed = parseFloat(rawZoom)
    if (!Number.isNaN(parsed)) distance = parsed
  }

  return { yaw, pitch, distance }
}
