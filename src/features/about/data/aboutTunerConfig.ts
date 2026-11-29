export type FloorLensMode = 'convex' | 'concave' | 'off'

export type MarbleWrapMode = 'reflection' | 'surface' | 'equirect'

export const MARBLE_WRAP_MODE_INDEX: Record<MarbleWrapMode, number> = {
  reflection: 0,
  surface: 1,
  equirect: 2,
}

export interface AboutSceneParams {
  // Gravitational Text Swell
  swellEnabled: boolean
  swellBulge: number
  swellRadius: number
  swellLensing: number
  swellRingOpacity: number
  swellGlowOpacity: number
  textSharpness: number
  // Marble Photo Wrapping & Ornament Shading
  marbleWrapMode: MarbleWrapMode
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

export const DEFAULT_ABOUT_PARAMS: AboutSceneParams = {
  swellEnabled: true,
  swellBulge: 0.90,
  swellRadius: 0.40,
  swellLensing: 0.105,
  swellRingOpacity: 0.0,
  swellGlowOpacity: 0.0,
  textSharpness: 0.90,
  marbleWrapMode: 'surface',
  marbleWrapZoom: 1.0,
  marbleFisheye: 0.36,
  marbleSwirlIntensity: 0.06,
  marbleGloss: 1.0,
  marbleChromaticAberration: 0.0,
  marbleGravity: 9.8,
  marbleRestitution: 0.50,
  marblePileStopZ: 2.28,
  floorLensMode: 'convex',
  floorLensStrength: 0.55,
  floorLensRadius: 2.8,
  floorGravityWellStrength: 4.5,
}

export const ABOUT_PARAM_BOUNDS = {
  swellBulge: { min: 0.0, max: 1.6, step: 0.05 },
  swellRadius: { min: 0.10, max: 0.70, step: 0.01 },
  swellLensing: { min: 0.0, max: 0.25, step: 0.005 },
  swellRingOpacity: { min: 0.0, max: 0.25, step: 0.01 },
  swellGlowOpacity: { min: 0.0, max: 0.20, step: 0.01 },
  textSharpness: { min: 0.0, max: 1.0, step: 0.05 },
  marbleWrapZoom: { min: 0.55, max: 1.60, step: 0.05 },
  marbleFisheye: { min: 0.0, max: 0.80, step: 0.02 },
  marbleSwirlIntensity: { min: 0.0, max: 0.40, step: 0.02 },
  marbleGloss: { min: 0.0, max: 1.50, step: 0.05 },
  marbleChromaticAberration: { min: 0.0, max: 0.15, step: 0.005 },
  marbleGravity: { min: 3.0, max: 14.0, step: 0.2 },
  marbleRestitution: { min: 0.10, max: 0.85, step: 0.02 },
  marblePileStopZ: { min: 1.20, max: 2.80, step: 0.04 },
  floorLensStrength: { min: 0.0, max: 1.5, step: 0.05 },
  floorLensRadius: { min: 1.0, max: 5.0, step: 0.1 },
  floorGravityWellStrength: { min: 0.0, max: 10.0, step: 0.5 },
}
