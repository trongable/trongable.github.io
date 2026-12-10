import type { MarbleTextureQuality } from '@/features/marbles/shaders/marbleTextureLoader'

export type { MarbleTextureQuality }

export type FloorLensMode = 'convex' | 'concave' | 'off'

export type MarbleWrapMode = 'reflection' | 'surface' | 'equirect'

export const MARBLE_WRAP_MODE_INDEX: Record<MarbleWrapMode, number> = {
  reflection: 0,
  surface: 1,
  equirect: 2,
}

export interface MarblesSceneParams {
  // Marble Photo Wrapping & Ornament Shading
  marbleWrapMode: MarbleWrapMode
  marbleTextureQuality: MarbleTextureQuality
  marbleWrapZoom: number
  marbleFisheye: number
  marbleSwirlIntensity: number
  marbleGloss: number
  marbleChromaticAberration: number
  // Marble Physics
  marbleGravity: number
  marbleRestitution: number
  marblePileStopZ: number
  // Floor Lensing & Gravity Well
  floorLensMode: FloorLensMode
  floorLensStrength: number
  floorLensRadius: number
  floorGravityWellStrength: number
}

export const DEFAULT_MARBLES_PARAMS: MarblesSceneParams = {
  marbleWrapMode: 'surface',
  marbleTextureQuality: '512',
  marbleWrapZoom: 1.0,
  marbleFisheye: 0.36,
  marbleSwirlIntensity: 0.06,
  marbleGloss: 1.0,
  marbleChromaticAberration: 0.0,
  marbleGravity: 9.8,
  marbleRestitution: 0.50,
  marblePileStopZ: 2.60,
  floorLensMode: 'concave',
  floorLensStrength: 0.55,
  floorLensRadius: 2.0,
  floorGravityWellStrength: 8.0,
}

export const MARBLES_PARAM_BOUNDS = {
  marbleWrapZoom: { min: 0.55, max: 1.60, step: 0.05 },
  marbleFisheye: { min: 0.0, max: 0.80, step: 0.02 },
  marbleSwirlIntensity: { min: 0.0, max: 0.40, step: 0.02 },
  marbleGloss: { min: 0.0, max: 1.50, step: 0.05 },
  marbleChromaticAberration: { min: 0.0, max: 0.15, step: 0.005 },
  marbleGravity: { min: 3.0, max: 14.0, step: 0.2 },
  marbleRestitution: { min: 0.10, max: 0.85, step: 0.02 },
  marblePileStopZ: { min: 1.20, max: 3.10, step: 0.04 },
  floorLensStrength: { min: 0.0, max: 1.5, step: 0.05 },
  floorLensRadius: { min: 1.0, max: 5.0, step: 0.1 },
  floorGravityWellStrength: { min: 0.0, max: 10.0, step: 0.5 },
}

/**
 * Resolves initial marble texture decode resolution from route query params
 * (`?marbleTex=full|hd` -> `'full'`, default `'512'`).
 */
export function resolveInitialMarbleTextureQuality(
  queryParams?: Record<string, string>
): MarbleTextureQuality {
  const raw = queryParams?.marbleTex?.toLowerCase()
  return raw === 'full' || raw === 'hd' ? 'full' : '512'
}
