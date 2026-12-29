import {
  computeHighlightColor,
  hexToRgb,
  hslToRgb,
  isValidHex,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
} from '@/utils/colorUtils'
import { safeGetStorageItem, safeSetStorageItem } from '@/utils/storageUtils'

export type AngelLandscapePresetId =
  | 'sky'
  | 'sunset'
  | 'meadow'
  | 'lavender'
  | 'aurora'
  | 'blossom'

export type AngelThemeId = AngelLandscapePresetId | 'custom'
export type AngelBackdropMode = 'pastel' | 'twilight'
export type AngelHudSurfaceMode = 'themed' | 'dark'

export interface AngelLandscapeTheme {
  id: AngelLandscapePresetId
  name: string
  label: string
  colors: readonly [string, string, string]
  primary: string
  secondary: string
  tertiary: string
  highlight: string
  pastelBg: string
  twilightBg: string
  pastelGradient: readonly [string, string, string]
  twilightGradient: readonly [string, string, string]
  rimLight: string
  hemiSky: string
  hemiGround: string
}

export const ANGEL_LANDSCAPE_THEME_IDS: readonly AngelLandscapePresetId[] = [
  'sky',
  'sunset',
  'meadow',
  'lavender',
  'aurora',
  'blossom',
]

export const ANGEL_LANDSCAPE_THEMES: Record<AngelLandscapePresetId, AngelLandscapeTheme> = {
  sky: {
    id: 'sky',
    name: 'Morning Sky',
    label: 'sky',
    colors: ['#9fd3f2', '#f6e2be', '#c2cdf8'],
    primary: '#9fd3f2',
    secondary: '#f6e2be',
    tertiary: '#c2cdf8',
    highlight: '#dff4ff',
    pastelBg: '#e5effc',
    twilightBg: '#1b2436',
    pastelGradient: ['#cbe5fa', '#e5effc', '#f8ebd6'],
    twilightGradient: ['#131926', '#1b2436', '#2a2738'],
    rimLight: '#f6e2be',
    hemiSky: '#eef7ff',
    hemiGround: '#2e3447',
  },
  sunset: {
    id: 'sunset',
    name: 'Golden Sunset',
    label: 'sunset',
    colors: ['#f5b2a4', '#f8d89c', '#eab0d4'],
    primary: '#f5b2a4',
    secondary: '#f8d89c',
    tertiary: '#eab0d4',
    highlight: '#ffe0d6',
    pastelBg: '#f7d5cc',
    twilightBg: '#2b1b2b',
    pastelGradient: ['#eec9e0', '#f7d5cc', '#fbe6bf'],
    twilightGradient: ['#1b1424', '#2b1b2b', '#382226'],
    rimLight: '#f8d89c',
    hemiSky: '#fff0e6',
    hemiGround: '#3b2431',
  },
  meadow: {
    id: 'meadow',
    name: 'Spring Meadow',
    label: 'meadow',
    colors: ['#a8dfb8', '#f2e39e', '#b3ddf2'],
    primary: '#a8dfb8',
    secondary: '#f2e39e',
    tertiary: '#b3ddf2',
    highlight: '#daf6e2',
    pastelBg: '#e0f2e4',
    twilightBg: '#172620',
    pastelGradient: ['#cce8f6', '#e0f2e4', '#f4f0cc'],
    twilightGradient: ['#121d22', '#172620', '#232b22'],
    rimLight: '#f2e39e',
    hemiSky: '#eefbf6',
    hemiGround: '#253328',
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender Hills',
    label: 'lavender',
    colors: ['#cdb6f2', '#f0bdd6', '#b5dcd2'],
    primary: '#cdb6f2',
    secondary: '#f0bdd6',
    tertiary: '#b5dcd2',
    highlight: '#ece0fc',
    pastelBg: '#efe0ee',
    twilightBg: '#251c30',
    pastelGradient: ['#dfd4f7', '#efe0ee', '#d9eee9'],
    twilightGradient: ['#181526', '#251c30', '#1d262b'],
    rimLight: '#f0bdd6',
    hemiSky: '#f5f0ff',
    hemiGround: '#2a283a',
  },
  aurora: {
    id: 'aurora',
    name: 'Glacier Aurora',
    label: 'aurora',
    colors: ['#96e6dc', '#c9b5f5', '#b9defa'],
    primary: '#96e6dc',
    secondary: '#c9b5f5',
    tertiary: '#b9defa',
    highlight: '#cff7f3',
    pastelBg: '#cdecf2',
    twilightBg: '#14272c',
    pastelGradient: ['#d8d2f6', '#cdecf2', '#dff2fc'],
    twilightGradient: ['#141526', '#14272c', '#1c2b38'],
    rimLight: '#c9b5f5',
    hemiSky: '#effaff',
    hemiGround: '#1e303a',
  },
  blossom: {
    id: 'blossom',
    name: 'Cherry Blossom',
    label: 'blossom',
    colors: ['#f5bed4', '#f8ebd0', '#b8daf2'],
    primary: '#f5bed4',
    secondary: '#f8ebd0',
    tertiary: '#b8daf2',
    highlight: '#fde2ee',
    pastelBg: '#f7dfe9',
    twilightBg: '#291a26',
    pastelGradient: ['#d3e8f8', '#f7dfe9', '#fbf0dc'],
    twilightGradient: ['#181a26', '#291a26', '#2e2228'],
    rimLight: '#b8daf2',
    hemiSky: '#fff2f7',
    hemiGround: '#322534',
  },
}

export const DEFAULT_ANGEL_THEME_ID: AngelLandscapePresetId = 'blossom'
export const DEFAULT_ANGEL_BACKDROP_MODE: AngelBackdropMode = 'pastel'
export const DEFAULT_ANGEL_HUD_SURFACE_MODE: AngelHudSurfaceMode = 'themed'

export const ANGEL_THEME_STORAGE_KEY = 'trongngyn_angel_theme'
export const ANGEL_CUSTOM_HEX_STORAGE_KEY = 'trongngyn_angel_custom_hex'
export const ANGEL_BACKDROP_STORAGE_KEY = 'trongngyn_angel_backdrop'
export const ANGEL_HUD_SURFACE_STORAGE_KEY = 'trongngyn_angel_hud_surface'

export interface AngelSceneParams {
  backdropMode: AngelBackdropMode
  hudSurfaceMode: AngelHudSurfaceMode
  lightAzimuthDeg: number
  lightElevationDeg: number
  lightFollowCamera: boolean
  keyLightIntensity: number
  rimLightIntensity: number
  ambientIntensity: number
}

export const DEFAULT_ANGEL_SCENE_PARAMS: AngelSceneParams = {
  backdropMode: DEFAULT_ANGEL_BACKDROP_MODE,
  hudSurfaceMode: DEFAULT_ANGEL_HUD_SURFACE_MODE,
  lightAzimuthDeg: 38,
  lightElevationDeg: 45,
  lightFollowCamera: true,
  keyLightIntensity: 1.6,
  rimLightIntensity: 0.65,
  ambientIntensity: 1.1,
}

export const ANGEL_SCENE_PARAM_BOUNDS = {
  lightAzimuthDeg: { min: -180, max: 180, step: 5 },
  lightElevationDeg: { min: -15, max: 85, step: 5 },
  keyLightIntensity: { min: 0.2, max: 3.0, step: 0.1 },
  rimLightIntensity: { min: 0.0, max: 2.0, step: 0.1 },
  ambientIntensity: { min: 0.2, max: 2.2, step: 0.1 },
} as const

export interface AngelHudPaletteTokens {
  bg: string
  surface: string
  border: string
  text: string
  hoverBg: string
  divider: string
  activeRing: string
  accentBorder: string
  titleBg: string
  titleBorder: string
  titleText: string
}

export interface ResolvedAngelTheme {
  id: AngelThemeId
  name: string
  colors: readonly [string, string, string]
  primary: string
  secondary: string
  tertiary: string
  highlight: string
  pastelBg: string
  twilightBg: string
  backgroundHex: string
  pastelGradient: readonly [string, string, string]
  twilightGradient: readonly [string, string, string]
  backgroundGradient: readonly [string, string, string]
  rimLight: string
  hemiSky: string
  hemiGround: string
  hud: AngelHudPaletteTokens
}

export function isValidAngelThemeId(val: unknown): val is AngelThemeId {
  if (typeof val !== 'string') return false
  return val === 'custom' || val in ANGEL_LANDSCAPE_THEMES
}

export function isValidAngelBackdropMode(val: unknown): val is AngelBackdropMode {
  return val === 'pastel' || val === 'twilight'
}

export function isValidAngelHudSurfaceMode(val: unknown): val is AngelHudSurfaceMode {
  return val === 'themed' || val === 'dark'
}

export function readInitialAngelThemeId(): AngelThemeId {
  const stored = safeGetStorageItem(ANGEL_THEME_STORAGE_KEY)
  return isValidAngelThemeId(stored) ? stored : DEFAULT_ANGEL_THEME_ID
}

export function persistAngelThemeId(id: AngelThemeId): void {
  safeSetStorageItem(ANGEL_THEME_STORAGE_KEY, id)
}

export function readInitialAngelCustomHex(): string {
  const stored = safeGetStorageItem(ANGEL_CUSTOM_HEX_STORAGE_KEY)
  if (stored && isValidHex(stored)) {
    return normalizeHex(stored) ?? ANGEL_LANDSCAPE_THEMES[DEFAULT_ANGEL_THEME_ID].primary
  }
  return ANGEL_LANDSCAPE_THEMES[DEFAULT_ANGEL_THEME_ID].primary
}

export function persistAngelCustomHex(hex: string): void {
  const normalized = normalizeHex(hex)
  if (normalized) {
    safeSetStorageItem(ANGEL_CUSTOM_HEX_STORAGE_KEY, normalized)
  }
}

export function readInitialAngelBackdropMode(): AngelBackdropMode {
  const stored = safeGetStorageItem(ANGEL_BACKDROP_STORAGE_KEY)
  return isValidAngelBackdropMode(stored) ? stored : DEFAULT_ANGEL_BACKDROP_MODE
}

export function persistAngelBackdropMode(mode: AngelBackdropMode): void {
  safeSetStorageItem(ANGEL_BACKDROP_STORAGE_KEY, mode)
}

export function readInitialAngelHudSurfaceMode(): AngelHudSurfaceMode {
  const stored = safeGetStorageItem(ANGEL_HUD_SURFACE_STORAGE_KEY)
  return isValidAngelHudSurfaceMode(stored) ? stored : DEFAULT_ANGEL_HUD_SURFACE_MODE
}

export function persistAngelHudSurfaceMode(mode: AngelHudSurfaceMode): void {
  safeSetStorageItem(ANGEL_HUD_SURFACE_STORAGE_KEY, mode)
}

function hexToRgba(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return `rgba(19, 18, 23, ${alpha})`
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

export function computeAngelHudPalette(
  primary: string,
  tertiary: string,
  highlight: string,
  backdropMode: AngelBackdropMode,
  hudSurfaceMode: AngelHudSurfaceMode
): AngelHudPaletteTokens {
  const titleBg = hexToRgba(primary, 0.76)

  if (hudSurfaceMode === 'dark') {
    return {
      bg: 'rgba(20, 19, 26, 0.75)',
      surface: 'rgba(19, 18, 23, 0.75)',
      border: hexToRgba(primary, 0.35),
      text: primary,
      hoverBg: hexToRgba(primary, 0.16),
      divider: hexToRgba(primary, 0.2),
      activeRing: highlight,
      accentBorder: hexToRgba(primary, 0.45),
      titleBg,
      titleBorder: hexToRgba(highlight, 0.65),
      titleText: '#1c1b22',
    }
  }

  if (backdropMode === 'pastel') {
    // Option 1: Airy frosted tertiary pastel with crisp dark slate ink
    const frostedTertiary = hexToRgba(tertiary, 0.75)
    return {
      bg: frostedTertiary,
      surface: frostedTertiary,
      border: 'rgba(28, 27, 34, 0.22)',
      text: '#1c1b22',
      hoverBg: hexToRgba(primary, 0.38),
      divider: 'rgba(28, 27, 34, 0.16)',
      activeRing: '#1c1b22',
      accentBorder: 'rgba(28, 27, 34, 0.28)',
      titleBg,
      titleBorder: 'rgba(28, 27, 34, 0.28)',
      titleText: '#1c1b22',
    }
  }

  // Twilight backdrop: rich colored mid-dark tint derived from tertiary (not neutral black/gray)
  const rgb = hexToRgb(tertiary)
  let tintedHex = '#2a3a52'
  if (rgb) {
    const [h, s] = rgbToHsl(rgb[0], rgb[1], rgb[2])
    tintedHex = shiftHslToHex(h, Math.min(0.48, Math.max(0.28, s * 0.75)), 0.24)
  }
  const frostedTinted = hexToRgba(tintedHex, 0.75)
  return {
    bg: frostedTinted,
    surface: frostedTinted,
    border: hexToRgba(primary, 0.38),
    text: primary,
    hoverBg: hexToRgba(primary, 0.18),
    divider: hexToRgba(primary, 0.22),
    activeRing: highlight,
    accentBorder: hexToRgba(primary, 0.48),
    titleBg,
    titleBorder: hexToRgba(highlight, 0.65),
    titleText: '#1c1b22',
  }
}

function shiftHslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l)
  return rgbToHex(r, g, b)
}

function deriveCustomLandscapeBackdrops(primaryHex: string): {
  secondary: string
  tertiary: string
  pastelGradient: readonly [string, string, string]
  twilightGradient: readonly [string, string, string]
  hemiSky: string
  hemiGround: string
} {
  const fallback = ANGEL_LANDSCAPE_THEMES[DEFAULT_ANGEL_THEME_ID]
  const rgb = hexToRgb(primaryHex)
  if (!rgb) {
    return {
      secondary: fallback.secondary,
      tertiary: fallback.tertiary,
      pastelGradient: fallback.pastelGradient,
      twilightGradient: fallback.twilightGradient,
      hemiSky: fallback.hemiSky,
      hemiGround: fallback.hemiGround,
    }
  }
  const [h, s] = rgbToHsl(rgb[0], rgb[1], rgb[2])
  const softS = Math.min(0.65, Math.max(0.2, s * 0.72))
  const duskS = Math.min(0.34, Math.max(0.14, s * 0.45))

  const secondary = shiftHslToHex((h + 42) % 360, softS, 0.84)
  const tertiary = shiftHslToHex((h + 318) % 360, softS, 0.82)

  return {
    secondary,
    tertiary,
    pastelGradient: [
      shiftHslToHex((h + 325) % 360, softS * 0.85, 0.89),
      shiftHslToHex(h, softS * 0.75, 0.91),
      shiftHslToHex((h + 40) % 360, softS * 0.85, 0.92),
    ],
    twilightGradient: [
      shiftHslToHex((h + 325) % 360, duskS, 0.1),
      shiftHslToHex(h, duskS, 0.14),
      shiftHslToHex((h + 38) % 360, duskS * 0.95, 0.17),
    ],
    hemiSky: shiftHslToHex(h, softS * 0.55, 0.96),
    hemiGround: shiftHslToHex((h + 20) % 360, duskS, 0.2),
  }
}

export function resolveAngelTheme(
  themeId: AngelThemeId,
  customHex: string,
  backdropMode: AngelBackdropMode,
  hudSurfaceMode: AngelHudSurfaceMode = DEFAULT_ANGEL_HUD_SURFACE_MODE
): ResolvedAngelTheme {
  if (themeId !== 'custom' && ANGEL_LANDSCAPE_THEMES[themeId]) {
    const preset = ANGEL_LANDSCAPE_THEMES[themeId]
    return {
      id: preset.id,
      name: preset.name,
      colors: preset.colors,
      primary: preset.primary,
      secondary: preset.secondary,
      tertiary: preset.tertiary,
      highlight: preset.highlight,
      pastelBg: preset.pastelBg,
      twilightBg: preset.twilightBg,
      backgroundHex: backdropMode === 'pastel' ? preset.pastelBg : preset.twilightBg,
      pastelGradient: preset.pastelGradient,
      twilightGradient: preset.twilightGradient,
      backgroundGradient:
        backdropMode === 'pastel' ? preset.pastelGradient : preset.twilightGradient,
      rimLight: preset.rimLight,
      hemiSky: preset.hemiSky,
      hemiGround: preset.hemiGround,
      hud: computeAngelHudPalette(
        preset.primary,
        preset.tertiary,
        preset.highlight,
        backdropMode,
        hudSurfaceMode
      ),
    }
  }

  const primary = normalizeHex(customHex) ?? ANGEL_LANDSCAPE_THEMES[DEFAULT_ANGEL_THEME_ID].primary
  const highlight = computeHighlightColor(primary)
  const derived = deriveCustomLandscapeBackdrops(primary)
  return {
    id: 'custom',
    name: 'Custom Landscape',
    colors: [primary, derived.secondary, derived.tertiary],
    primary,
    secondary: derived.secondary,
    tertiary: derived.tertiary,
    highlight,
    pastelBg: derived.pastelGradient[1],
    twilightBg: derived.twilightGradient[1],
    backgroundHex:
      backdropMode === 'pastel' ? derived.pastelGradient[1] : derived.twilightGradient[1],
    pastelGradient: derived.pastelGradient,
    twilightGradient: derived.twilightGradient,
    backgroundGradient:
      backdropMode === 'pastel' ? derived.pastelGradient : derived.twilightGradient,
    rimLight: derived.secondary,
    hemiSky: derived.hemiSky,
    hemiGround: derived.hemiGround,
    hud: computeAngelHudPalette(
      primary,
      derived.tertiary,
      highlight,
      backdropMode,
      hudSurfaceMode
    ),
  }
}
