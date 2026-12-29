import {
  ACCESSORY_COLOR_PRESETS,
  ANGEL_AVATAR_SCHEMA_STORAGE_KEY,
  ANGEL_AVATAR_SCHEMA_VERSION,
  ANGEL_AVATAR_STORAGE_KEY,
  AngelAvatarConfig,
  BOTTOM_COLOR_PRESETS,
  DEFAULT_ANGEL_CONFIG,
  EYE_COLOR_PRESETS,
  EYE_STYLES,
  FOOTWEAR_COLOR_PRESETS,
  HAIR_COLOR_PRESETS,
  MOUTH_STYLES,
  SKIN_TONE_PRESETS,
  TOP_COLOR_PRESETS,
  WING_COLOR_PRESETS,
  findWardrobeItem,
  getItemsByCategory,
} from '@/features/angel/data/angelCatalog'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'
import { safeGetStorageItem, safeSetStorageItem } from '@/utils/storageUtils'

export function randomizeAngelConfig(
  currentContainer: AngelContainerStyle = DEFAULT_ANGEL_CONFIG.containerStyle
): AngelAvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]
  const hairPool = getItemsByCategory('hair')
  const topPool = getItemsByCategory('tops')
  const bottomPool = getItemsByCategory('bottoms')
  const shoePool = getItemsByCategory('footwear')
  const accPool = getItemsByCategory('accessories')

  const chosenAcc: string[] = []
  for (const acc of accPool) {
    if (Math.random() > 0.55) {
      chosenAcc.push(acc.id)
    }
  }

  return {
    skinTone: pick(SKIN_TONE_PRESETS).hex,
    eyeStyle: pick(EYE_STYLES).id,
    eyeColor: pick(EYE_COLOR_PRESETS).hex,
    blushIntensity: 0.4 + Math.random() * 0.5,
    blushColor: '#ff8a9b',
    freckles: Math.random() > 0.65,
    mouthStyle: pick(MOUTH_STYLES).id,
    wingsEnabled: Math.random() > 0.2,
    wingColor: pick(WING_COLOR_PRESETS).hex,
    hairId: pick(hairPool).id,
    hairColor: pick(HAIR_COLOR_PRESETS).hex,
    accessoryIds: chosenAcc,
    accessoryColor: pick(ACCESSORY_COLOR_PRESETS).hex,
    topId: pick(topPool).id,
    topColor: pick(TOP_COLOR_PRESETS).hex,
    bottomId: pick(bottomPool).id,
    bottomColor: pick(BOTTOM_COLOR_PRESETS).hex,
    footwearId: pick(shoePool).id,
    footwearColor: pick(FOOTWEAR_COLOR_PRESETS).hex,
    containerStyle: currentContainer,
  }
}

export function encodeAngelConfig(config: AngelAvatarConfig): string {
  try {
    const json = JSON.stringify(config)
    const bytes = new TextEncoder().encode(json)
    let bin = ''
    bytes.forEach((b) => {
      bin += String.fromCharCode(b)
    })
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  } catch {
    return ''
  }
}

export function decodeAngelConfig(encoded: string | null | undefined): AngelAvatarConfig | null {
  if (!encoded || typeof encoded !== 'string') return null
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4)
    const bin = atob(padded)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<AngelAvatarConfig>
    if (!parsed || typeof parsed !== 'object') return null

    const validHair = findWardrobeItem('hair', parsed.hairId ?? '')?.id ?? DEFAULT_ANGEL_CONFIG.hairId
    const validTop = findWardrobeItem('tops', parsed.topId ?? '')?.id ?? DEFAULT_ANGEL_CONFIG.topId
    const validBottom =
      findWardrobeItem('bottoms', parsed.bottomId ?? '')?.id ?? DEFAULT_ANGEL_CONFIG.bottomId
    const validFootwear =
      findWardrobeItem('footwear', parsed.footwearId ?? '')?.id ?? DEFAULT_ANGEL_CONFIG.footwearId
    const validAccessories = Array.isArray(parsed.accessoryIds)
      ? parsed.accessoryIds.filter((id) => Boolean(findWardrobeItem('accessories', id)))
      : []

    return {
      ...DEFAULT_ANGEL_CONFIG,
      ...parsed,
      hairId: validHair,
      topId: validTop,
      bottomId: validBottom,
      footwearId: validFootwear,
      accessoryIds: validAccessories,
      blushIntensity:
        typeof parsed.blushIntensity === 'number'
          ? Math.max(0, Math.min(1, parsed.blushIntensity))
          : DEFAULT_ANGEL_CONFIG.blushIntensity,
    }
  } catch {
    return null
  }
}

export function readInitialAngelConfig(queryParamA?: string): AngelAvatarConfig {
  const fromUrl = decodeAngelConfig(queryParamA)
  if (fromUrl) return fromUrl
  const stored = safeGetStorageItem(ANGEL_AVATAR_STORAGE_KEY)
  const decoded = decodeAngelConfig(stored)
  if (!decoded) return DEFAULT_ANGEL_CONFIG

  const schemaVersion = safeGetStorageItem(ANGEL_AVATAR_SCHEMA_STORAGE_KEY)
  if (schemaVersion !== ANGEL_AVATAR_SCHEMA_VERSION && decoded.containerStyle === 'none') {
    return {
      ...decoded,
      containerStyle: DEFAULT_ANGEL_CONFIG.containerStyle,
    }
  }
  return decoded
}

export function persistAngelConfig(config: AngelAvatarConfig): void {
  safeSetStorageItem(ANGEL_AVATAR_STORAGE_KEY, encodeAngelConfig(config))
  safeSetStorageItem(ANGEL_AVATAR_SCHEMA_STORAGE_KEY, ANGEL_AVATAR_SCHEMA_VERSION)
}

export function toggleAccessory(currentIds: string[], targetId: string): string[] {
  const exists = currentIds.includes(targetId)
  if (exists) {
    return currentIds.filter((id) => id !== targetId)
  }
  const target = findWardrobeItem('accessories', targetId)
  const excluded = new Set(target?.excludes ?? [])
  return [...currentIds.filter((id) => !excluded.has(id)), targetId]
}
