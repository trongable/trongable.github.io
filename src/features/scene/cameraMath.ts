export const DEFAULT_ELEVATED_PITCH = 25.07
export const DEFAULT_ELEVATED_DIST = 6.017
export const DEFAULT_EYE_LEVEL_DIST = 6.0

export const ELEVATED_CAMERA_POS: [number, number, number] = [0, 2.55, 5.45]
export const EYE_LEVEL_CAMERA_POS: [number, number, number] = [0, 0, 6.0]

export interface CameraAngles {
  yaw: number      // -180 to 180 degrees
  pitch: number    // -85 to 85 degrees
  distance: number // 2.5 to 12.0 units
}

const DEG_TO_RAD = Math.PI / 180

export interface Vec3Target {
  set: (x: number, y: number, z: number) => unknown
}

/**
 * Writes spherical inspection angles (`yaw`, `pitch`, `distance`) into a pre-allocated
 * vector target in-place for zero-allocation `useFrame` updates.
 */
export function writeSphericalCameraPosition<T extends Vec3Target>(
  yawDeg: number,
  pitchDeg: number,
  distance: number,
  out: T
): T {
  const thetaRad = yawDeg * DEG_TO_RAD
  const phiRad = pitchDeg * DEG_TO_RAD
  out.set(
    distance * Math.cos(phiRad) * Math.sin(thetaRad),
    distance * Math.sin(phiRad),
    distance * Math.cos(phiRad) * Math.cos(thetaRad)
  )
  return out
}

/**
 * Converts spherical inspection angles (`yaw`, `pitch`, `distance`) to Cartesian camera coordinates.
 */
export function computeSphericalCameraPosition(
  yawDeg: number,
  pitchDeg: number,
  distance: number
): [number, number, number] {
  const thetaRad = yawDeg * DEG_TO_RAD
  const phiRad = pitchDeg * DEG_TO_RAD

  return [
    distance * Math.cos(phiRad) * Math.sin(thetaRad),
    distance * Math.sin(phiRad),
    distance * Math.cos(phiRad) * Math.cos(thetaRad),
  ]
}
