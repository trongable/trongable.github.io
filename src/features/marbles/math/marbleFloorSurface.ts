/**
 * Shared Gaussian floor-lensing heightfield, gradient, and sphere-vs-surface contact math
 * used by both WebGL floor/skatepark shaders and zero-allocation CPU marble physics.
 */
import type { FloorLensMode } from '@/features/marbles/data/marblesTunerConfig'

export const DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH = 4.5

export interface FloorLensSurfaceConfig {
  floorY: number
  cursorWorldX: number
  cursorWorldZ: number
  floorLensAmp: number // Signed world-Y peak displacement (-concave, +convex, 0 off)
  gravityWellRadius: number
}

export interface FloorSurfaceSample {
  y: number
  dhdx: number
  dhdz: number
  nx: number
  ny: number
  nz: number
  gaussian: number
}

export interface SphereFloorContact {
  minY: number
  nx: number
  ny: number
  nz: number
  gaussian: number
}

const CENTER_SAMPLE_SCRATCH: FloorSurfaceSample = {
  y: 0,
  dhdx: 0,
  dhdz: 0,
  nx: 0,
  ny: 1,
  nz: 0,
  gaussian: 0,
}

const CONTACT_SAMPLE_SCRATCH: FloorSurfaceSample = {
  y: 0,
  dhdx: 0,
  dhdz: 0,
  nx: 0,
  ny: 1,
  nz: 0,
  gaussian: 0,
}

/** Converts `FloorLensMode` to its vertical vertex displacement sign (`-1` concave, `+1` convex, `0` off). */
export function resolveFloorLensSign(mode: FloorLensMode | undefined): number {
  if (mode === 'concave') return -1
  if (mode === 'convex') return 1
  return 0
}

/**
 * Computes effective Gaussian floor amplitude from `floorLensStrength` and `floorGravityWellStrength`,
 * matching default `0.55` displacement at default `4.5` gravity well strength and flattening to `0` at `0`.
 */
export function computeEffectiveFloorAmplitude(
  floorLensStrength: number,
  gravityWellStrength: number
): number {
  return (
    Math.max(0, floorLensStrength) *
    (Math.max(0, gravityWellStrength) / DEFAULT_FLOOR_GRAVITY_WELL_STRENGTH)
  )
}

/**
 * Computes the isotropic Gaussian falloff `exp(-0.5 * distSq / r^2)`.
 */
export function computeGaussianFalloff(distSq: number, radius: number): number {
  return Math.exp((-0.5 * distSq) / (radius * radius))
}

/**
 * Evaluates the Gaussian floor height, partial derivatives `(dh/dx, dh/dz)`, and upward unit normal
 * at world `(x, z)`, mutating `out` in place (zero allocations).
 */
export function evaluateFloorSurfaceAt(
  x: number,
  z: number,
  cfg: FloorLensSurfaceConfig,
  out: FloorSurfaceSample
): void {
  if (Math.abs(cfg.floorLensAmp) <= 1e-6) {
    out.y = cfg.floorY
    out.dhdx = 0
    out.dhdz = 0
    out.nx = 0
    out.ny = 1
    out.nz = 0
    out.gaussian = 0
    return
  }

  const dx = x - cfg.cursorWorldX
  const dz = z - cfg.cursorWorldZ
  const r = Math.max(0.5, cfg.gravityWellRadius)
  const invR2 = 1 / (r * r)
  const distSq = dx * dx + dz * dz
  const gaussian = computeGaussianFalloff(distSq, r)
  const disp = cfg.floorLensAmp * gaussian

  const dhdx = -disp * dx * invR2
  const dhdz = -disp * dz * invR2
  const rawNx = -dhdx
  const rawNz = -dhdz
  const invLen = 1 / Math.sqrt(rawNx * rawNx + 1 + rawNz * rawNz)

  out.y = cfg.floorY + disp
  out.dhdx = dhdx
  out.dhdz = dhdz
  out.nx = rawNx * invLen
  out.ny = invLen
  out.nz = rawNz * invLen
  out.gaussian = gaussian
}

/**
 * Evaluates tangent sphere-vs-curved-floor contact height (`minY`) and unit contact normal
 * at sphere center `(x, z)` and `radius`, mutating `out` in place (zero allocations).
 */
export function evaluateSphereFloorContact(
  x: number,
  z: number,
  radius: number,
  cfg: FloorLensSurfaceConfig,
  out: SphereFloorContact
): void {
  if (Math.abs(cfg.floorLensAmp) <= 1e-6) {
    out.minY = cfg.floorY + radius
    out.nx = 0
    out.ny = 1
    out.nz = 0
    out.gaussian = 0
    return
  }

  evaluateFloorSurfaceAt(x, z, cfg, CENTER_SAMPLE_SCRATCH)

  // Step along surface normal onto the curved floor contact point so steep slopes never clip the sphere
  let px = x - radius * CENTER_SAMPLE_SCRATCH.nx
  let pz = z - radius * CENTER_SAMPLE_SCRATCH.nz

  // Clamp contact probe so narrow convex peaks do not overshoot past the well center
  const relX = x - cfg.cursorWorldX
  const relPx = px - cfg.cursorWorldX
  if (relX * relPx < 0) px = cfg.cursorWorldX
  const relZ = z - cfg.cursorWorldZ
  const relPz = pz - cfg.cursorWorldZ
  if (relZ * relPz < 0) pz = cfg.cursorWorldZ

  evaluateFloorSurfaceAt(px, pz, cfg, CONTACT_SAMPLE_SCRATCH)

  const minYFromCenter = CENTER_SAMPLE_SCRATCH.y + radius * CENTER_SAMPLE_SCRATCH.ny
  const minYFromContact = CONTACT_SAMPLE_SCRATCH.y + radius * CONTACT_SAMPLE_SCRATCH.ny

  if (minYFromContact >= minYFromCenter) {
    out.minY = minYFromContact
    out.nx = CONTACT_SAMPLE_SCRATCH.nx
    out.ny = CONTACT_SAMPLE_SCRATCH.ny
    out.nz = CONTACT_SAMPLE_SCRATCH.nz
    out.gaussian = Math.max(CENTER_SAMPLE_SCRATCH.gaussian, CONTACT_SAMPLE_SCRATCH.gaussian)
  } else {
    out.minY = minYFromCenter
    out.nx = CENTER_SAMPLE_SCRATCH.nx
    out.ny = CENTER_SAMPLE_SCRATCH.ny
    out.nz = CENTER_SAMPLE_SCRATCH.nz
    out.gaussian = CENTER_SAMPLE_SCRATCH.gaussian
  }
}
