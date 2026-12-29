import { describe, it, expect } from 'vitest'
import {
  ANGEL_LANDSCAPE_THEME_IDS,
  ANGEL_LANDSCAPE_THEMES,
  DEFAULT_ANGEL_BACKDROP_MODE,
  DEFAULT_ANGEL_HUD_SURFACE_MODE,
  DEFAULT_ANGEL_THEME_ID,
  isValidAngelBackdropMode,
  isValidAngelHudSurfaceMode,
  isValidAngelThemeId,
  resolveAngelTheme,
} from '@/features/angel/data/angelTunerConfig'
import { getContrastRatio } from '@/utils/colorUtils'

describe('angelTunerConfig', () => {
  it('defines 6 pastel landscape themes with legible primary/highlight contrast on dark HUD surfaces', () => {
    expect(ANGEL_LANDSCAPE_THEME_IDS).toEqual([
      'sky',
      'sunset',
      'meadow',
      'lavender',
      'aurora',
      'blossom',
    ])

    for (const id of ANGEL_LANDSCAPE_THEME_IDS) {
      const theme = ANGEL_LANDSCAPE_THEMES[id]
      expect(theme.colors).toHaveLength(3)
      expect(theme.pastelGradient).toHaveLength(3)
      expect(theme.twilightGradient).toHaveLength(3)
      expect(new Set(theme.colors).size).toBe(3)
      expect(theme.primary).toMatch(/^#[0-9a-f]{6}$/i)
      expect(theme.secondary).toMatch(/^#[0-9a-f]{6}$/i)
      expect(theme.tertiary).toMatch(/^#[0-9a-f]{6}$/i)
      expect(theme.highlight).toMatch(/^#[0-9a-f]{6}$/i)
      expect(theme.pastelBg).toMatch(/^#[0-9a-f]{6}$/i)
      expect(theme.twilightBg).toMatch(/^#[0-9a-f]{6}$/i)
      expect(getContrastRatio(theme.primary, '#131217')).toBeGreaterThanOrEqual(7)
      expect(getContrastRatio(theme.primary, theme.twilightBg)).toBeGreaterThanOrEqual(6)
    }
  })

  it('validates theme IDs and backdrop modes', () => {
    expect(isValidAngelThemeId('sky')).toBe(true)
    expect(isValidAngelThemeId('sunset')).toBe(true)
    expect(isValidAngelThemeId('custom')).toBe(true)
    expect(isValidAngelThemeId('unknown')).toBe(false)
    expect(isValidAngelThemeId(42)).toBe(false)

    expect(isValidAngelBackdropMode('pastel')).toBe(true)
    expect(isValidAngelBackdropMode('twilight')).toBe(true)
    expect(isValidAngelBackdropMode('neon')).toBe(false)

    expect(isValidAngelHudSurfaceMode('themed')).toBe(true)
    expect(isValidAngelHudSurfaceMode('dark')).toBe(true)
    expect(isValidAngelHudSurfaceMode('glass')).toBe(false)
  })

  it('resolves preset and custom landscape themes for both pastel sky and deep dusk backdrops', () => {
    const skyTwilight = resolveAngelTheme('sky', '#ffffff', 'twilight')
    expect(skyTwilight.backgroundHex).toBe(ANGEL_LANDSCAPE_THEMES.sky.twilightBg)
    expect(skyTwilight.primary).toBe(ANGEL_LANDSCAPE_THEMES.sky.primary)

    const sunsetPastel = resolveAngelTheme('sunset', '#ffffff', 'pastel')
    expect(sunsetPastel.backgroundHex).toBe(ANGEL_LANDSCAPE_THEMES.sunset.pastelBg)
    expect(sunsetPastel.name).toBe('Golden Sunset')

    const customPastel = resolveAngelTheme('custom', '#8cc5e8', 'pastel')
    expect(customPastel.id).toBe('custom')
    expect(customPastel.primary).toBe('#8cc5e8')
    expect(customPastel.colors).toHaveLength(3)
    expect(customPastel.backgroundGradient).toEqual(customPastel.pastelGradient)
    expect(customPastel.backgroundHex).toBe(customPastel.pastelBg)

    const customTwilight = resolveAngelTheme('custom', '#8cc5e8', 'twilight')
    expect(customTwilight.backgroundGradient).toEqual(customTwilight.twilightGradient)
    expect(customTwilight.backgroundHex).toBe(customTwilight.twilightBg)

    expect(DEFAULT_ANGEL_THEME_ID).toBe('blossom')
    expect(DEFAULT_ANGEL_BACKDROP_MODE).toBe('pastel')
    expect(DEFAULT_ANGEL_HUD_SURFACE_MODE).toBe('themed')
  })

  it('computes distinct airy pastel HUD surfaces, tinted twilight surfaces, and dark fallback', () => {
    const blossomThemed = resolveAngelTheme('blossom', '#ffffff', 'pastel', 'themed')
    // Uses tertiary (#b8daf2 -> 184, 218, 242), distinct from primary (#f5bed4 -> 245, 190, 212)
    expect(blossomThemed.hud.surface).toBe('rgba(184, 218, 242, 0.75)')
    expect(blossomThemed.hud.bg).toBe('rgba(184, 218, 242, 0.75)')
    expect(blossomThemed.hud.titleBg).toBe('rgba(245, 190, 212, 0.76)')
    expect(blossomThemed.hud.text).toBe('#1c1b22')

    const blossomTwilight = resolveAngelTheme('blossom', '#ffffff', 'twilight', 'themed')
    expect(blossomTwilight.hud.surface).not.toBe('rgba(19, 18, 23, 0.75)')
    expect(blossomTwilight.hud.text).toBe(blossomTwilight.primary)

    const blossomDark = resolveAngelTheme('blossom', '#ffffff', 'pastel', 'dark')
    expect(blossomDark.hud.surface).toBe('rgba(19, 18, 23, 0.75)')
    expect(blossomDark.hud.bg).toBe('rgba(20, 19, 26, 0.75)')
    expect(blossomDark.hud.text).toBe(blossomDark.primary)
  })
})
