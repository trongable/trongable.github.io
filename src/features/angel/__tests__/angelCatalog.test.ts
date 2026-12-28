import { describe, it, expect } from 'vitest'
import {
  ACCESSORY_COLOR_PRESETS,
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
  randomizeAngelConfig,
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
})
