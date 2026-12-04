export interface AboutBioParams {
  // Gravitational Text Swell
  swellEnabled: boolean
  swellBulge: number
  swellRadius: number
  swellLensing: number
  swellRingOpacity: number
  swellGlowOpacity: number
  textSharpness: number
}

export const DEFAULT_ABOUT_BIO_PARAMS: AboutBioParams = {
  swellEnabled: true,
  swellBulge: 0.90,
  swellRadius: 0.40,
  swellLensing: 0.105,
  swellRingOpacity: 0.0,
  swellGlowOpacity: 0.0,
  textSharpness: 0.90,
}

export const ABOUT_BIO_PARAM_BOUNDS = {
  swellBulge: { min: 0.0, max: 1.6, step: 0.05 },
  swellRadius: { min: 0.10, max: 0.70, step: 0.01 },
  swellLensing: { min: 0.0, max: 0.25, step: 0.005 },
  swellRingOpacity: { min: 0.0, max: 0.25, step: 0.01 },
  swellGlowOpacity: { min: 0.0, max: 0.20, step: 0.01 },
  textSharpness: { min: 0.0, max: 1.0, step: 0.05 },
}
