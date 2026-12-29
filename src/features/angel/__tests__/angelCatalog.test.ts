import { describe, it, expect } from 'vitest'
import {
  ACCESSORY_COLOR_PRESETS,
  ANGEL_AVATAR_SCHEMA_STORAGE_KEY,
  ANGEL_AVATAR_SCHEMA_VERSION,
  ANGEL_AVATAR_STORAGE_KEY,
  BOTTOM_COLOR_PRESETS,
  DEFAULT_ANGEL_CONFIG,
  EYE_COLOR_PRESETS,
  FOOTWEAR_COLOR_PRESETS,
  HAIR_COLOR_PRESETS,
  SKIN_TONE_PRESETS,
  TOP_COLOR_PRESETS,
  WING_COLOR_PRESETS,
  getItemsByCategory,
} from '@/features/angel/data/angelCatalog'
import {
  decodeAngelConfig,
  encodeAngelConfig,
  persistAngelConfig,
  randomizeAngelConfig,
  readInitialAngelConfig,
  toggleAccessory,
} from '@/features/angel/data/angelConfig'

describe('angelCatalog', () => {
  it('defaults to a bald and nude angel base with wings', () => {
    expect(DEFAULT_ANGEL_CONFIG.hairId).toBe('none')
    expect(DEFAULT_ANGEL_CONFIG.topId).toBe('none')
    expect(DEFAULT_ANGEL_CONFIG.bottomId).toBe('none')
    expect(DEFAULT_ANGEL_CONFIG.footwearId).toBe('none')
    expect(DEFAULT_ANGEL_CONFIG.accessoryIds).toEqual([])
    expect(DEFAULT_ANGEL_CONFIG.wingsEnabled).toBe(true)
    expect(DEFAULT_ANGEL_CONFIG.containerStyle).toBe('pedestal')
  })

  it('round-trips avatar configuration through URL encoding', () => {
    const custom = {
      ...DEFAULT_ANGEL_CONFIG,
      skinTone: '#d99e78',
      hairId: 'short-crop',
      topId: 'oversized-hoodie',
      bottomId: 'cargo-pants',
      footwearId: 'sneakers',
      accessoryIds: ['round-glasses', 'halo'],
    }
    const encoded = encodeAngelConfig(custom)
    expect(encoded.length).toBeGreaterThan(10)
    const decoded = decodeAngelConfig(encoded)
    expect(decoded).toEqual(custom)
  })

  it('sanitizes invalid item IDs and malformed payloads safely', () => {
    expect(decodeAngelConfig('not-valid-base64!!!')).toBeNull()
    const badJson = btoa(JSON.stringify({ hairId: 'nonexistent', topId: 'graphic-tee', accessoryIds: ['bad', 'halo'] }))
    const decoded = decodeAngelConfig(badJson)
    expect(decoded?.hairId).toBe('none')
    expect(decoded?.topId).toBe('graphic-tee')
    expect(decoded?.accessoryIds).toEqual(['halo'])
  })

  it('toggles accessories cleanly', () => {
    const added = toggleAccessory([], 'halo')
    expect(added).toEqual(['halo'])
    const addedSecond = toggleAccessory(added, 'round-glasses')
    expect(addedSecond).toEqual(['halo', 'round-glasses'])
    const removed = toggleAccessory(addedSecond, 'halo')
    expect(removed).toEqual(['round-glasses'])
  })

  it('provides starter items for every wardrobe category and randomizes validly', () => {
    expect(getItemsByCategory('hair').length).toBeGreaterThanOrEqual(3)
    expect(getItemsByCategory('accessories').length).toBeGreaterThanOrEqual(2)
    expect(getItemsByCategory('tops').length).toBeGreaterThanOrEqual(3)
    expect(getItemsByCategory('bottoms').length).toBeGreaterThanOrEqual(3)
    expect(getItemsByCategory('footwear').length).toBeGreaterThanOrEqual(3)

    const rand = randomizeAngelConfig('pedestal')
    expect(rand.containerStyle).toBe('pedestal')
    expect(rand.skinTone).toMatch(/^#/)

    const ids = SKIN_TONE_PRESETS.map((t) => t.id)
    expect(ids.length).toBeGreaterThanOrEqual(8)
    expect(ids).not.toContain('pastel-mint')
    expect(ids).not.toContain('pastel-lilac')

    const eyeHexes = EYE_COLOR_PRESETS.map((c) => c.hex)
    expect(eyeHexes).toContain(DEFAULT_ANGEL_CONFIG.eyeColor)
    expect(eyeHexes).not.toContain('#e2f872')
    expect(eyeHexes).not.toContain('#eb6b34')

    expect(WING_COLOR_PRESETS[0].hex).toBe('#faf8f5')
    expect(HAIR_COLOR_PRESETS.map((c) => c.hex)).toContain(DEFAULT_ANGEL_CONFIG.hairColor)
    expect(ACCESSORY_COLOR_PRESETS.map((c) => c.hex)).toContain(DEFAULT_ANGEL_CONFIG.accessoryColor)
    expect(TOP_COLOR_PRESETS.length).toBe(25)
    expect(TOP_COLOR_PRESETS.map((c) => c.hex)).toContain(DEFAULT_ANGEL_CONFIG.topColor)
    expect(BOTTOM_COLOR_PRESETS.length).toBe(25)
    expect(BOTTOM_COLOR_PRESETS.map((c) => c.hex)).toContain(DEFAULT_ANGEL_CONFIG.bottomColor)
    expect(FOOTWEAR_COLOR_PRESETS.length).toBe(25)
    expect(FOOTWEAR_COLOR_PRESETS.map((c) => c.hex)).toContain(DEFAULT_ANGEL_CONFIG.footwearColor)
  })

  it('migrates legacy unversioned localStorage containerStyle none to pedestal while preserving v2 explicit none and URL params', () => {
    window.localStorage.clear()
    try {
      const legacyNone = { ...DEFAULT_ANGEL_CONFIG, hairId: 'short-crop', containerStyle: 'none' as const }
      window.localStorage.setItem(ANGEL_AVATAR_STORAGE_KEY, encodeAngelConfig(legacyNone))
      // No schema key -> legacy pre-pedestal default upgrades to 'pedestal', keeping outfit
      const migrated = readInitialAngelConfig()
      expect(migrated.containerStyle).toBe('pedestal')
      expect(migrated.hairId).toBe('short-crop')

      // Explicit URL param ?a= with 'none' is still respected verbatim
      expect(readInitialAngelConfig(encodeAngelConfig(legacyNone)).containerStyle).toBe('none')

      // Persisting under schema v2 preserves explicit 'none'
      persistAngelConfig(legacyNone)
      expect(window.localStorage.getItem(ANGEL_AVATAR_SCHEMA_STORAGE_KEY)).toBe(
        ANGEL_AVATAR_SCHEMA_VERSION
      )
      expect(readInitialAngelConfig().containerStyle).toBe('none')

      // Default randomize fallback uses 'pedestal'
      expect(randomizeAngelConfig().containerStyle).toBe('pedestal')
    } finally {
      window.localStorage.clear()
    }
  })
})
