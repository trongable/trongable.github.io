export const BISMUTH_MELTING_POINT_C = 271.5

export type BismuthGrowthStage = 'nucleating' | 'growing' | 'oxidizing' | 'solid'

export interface BismuthParams {
  seed: number
  /** Bulk cooling rate dT/dt [0.15 (slow/large terraces) .. 1.0 (fast/dense cluster)] */
  coolingRate: number
  /** Extraction temperature in °C [225 (cooler/silver-cyan) .. 266 (hotter/gold-magenta)] */
  pullTemp: number
  /** Melt purity [0.95 .. 0.9999]; higher = crisper rectilinear hopper steps */
  purity: number
  /** Effective melt depth / volume [0.4 .. 1.5]; controls funnel depth & branching */
  poolDepth: number
  /** Fine oxide thickness bias in nm [-60 .. +60] */
  oxideBias: number
  /** Thin-film interference saturation [0.0 .. 1.2] */
  iridescenceStrength: number
  /** Metallic base tint [0 = cool silver, 1 = warm champagne gold] */
  goldSilverBalance: number
  /** Playback speed multiplier for mid-air crystallization [0.25 .. 2.5] */
  growthSpeed: number
  /** Gentle turntable rotation speed when idle [0.0 .. 1.0] */
  autoRotateSpeed: number
}

export const DEFAULT_BISMUTH_PARAMS: BismuthParams = {
  seed: 4217,
  coolingRate: 0.42,
  pullTemp: 252,
  purity: 0.994,
  poolDepth: 1.0,
  oxideBias: 0,
  iridescenceStrength: 0.9,
  goldSilverBalance: 0.48,
  growthSpeed: 1.0,
  autoRotateSpeed: 0.16,
}

export interface BismuthTelemetry {
  tempC: number
  stage: BismuthGrowthStage
  meanOxideNm: number
  progress: number
}

/**
 * Generates a 4-digit deterministic crystal seed in [1000, 9999].
 */
export function generateRandomBismuthSeed(): number {
  return Math.floor(1000 + Math.random() * 9000)
}

/**
 * Maps pull temperature (°C) and optional bias to mean Bi2O3 oxide thickness (nm).
 * Hotter pulls oxidize rapidly in air -> thicker films (gold, bronze, magenta, violet).
 * Cooler pulls oxidize more slowly -> thinner films (silver, pale gold, cyan-blue).
 */
export function computeMeanOxideThicknessNm(pullTemp: number, oxideBias = 0): number {
  const clampedTemp = Math.min(268, Math.max(220, pullTemp))
  const tNorm = (clampedTemp - 225) / (266 - 225)
  const baseNm = 78 + tNorm * 168
  return Math.min(340, Math.max(45, baseNm + oxideBias))
}

/**
 * Computes real-time cooling temperature, crystal growth stage, and active oxide thickness
 * for a normalized crystallization progress [0..1].
 */
export function computeCoolingTelemetry(
  progress: number,
  params: Pick<BismuthParams, 'pullTemp' | 'oxideBias'>
): BismuthTelemetry {
  const p = Math.min(1, Math.max(0, progress))
  // Exponential-style cooling curve from melting point (271.5°C) down toward pullTemp
  const coolCurve = 1 - Math.pow(1 - p, 1.45)
  const tempC = BISMUTH_MELTING_POINT_C - (BISMUTH_MELTING_POINT_C - params.pullTemp) * coolCurve

  let stage: BismuthGrowthStage = 'solid'
  if (p < 0.16) {
    stage = 'nucleating'
  } else if (p < 0.82) {
    stage = 'growing'
  } else if (p < 0.995) {
    stage = 'oxidizing'
  }

  return {
    tempC,
    stage,
    meanOxideNm: computeMeanOxideThicknessNm(params.pullTemp, params.oxideBias),
    progress: p,
  }
}

/**
 * Parses an integer seed from URL query params if valid, otherwise returns fallback.
 */
export function parseSeedQueryParam(rawSeed: string | undefined, fallback: number): number {
  if (!rawSeed) return fallback
  const parsed = Number.parseInt(rawSeed, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback
  return Math.min(999999, Math.max(1, parsed))
}
