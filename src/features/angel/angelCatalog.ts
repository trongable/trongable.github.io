import type { AngelContainerStyle } from '@/features/angel/angelContainerMeta'

export type AngelCategory =
  | 'body'
  | 'hair'
  | 'accessories'
  | 'tops'
  | 'bottoms'
  | 'footwear'
  | 'stage'

export type EyeStyle = 'side-glance' | 'forward' | 'happy' | 'wink' | 'starlight'
export type MouthStyle = 'smile' | 'pout' | 'grin'

export interface AngelAvatarConfig {
  skinTone: string
  eyeStyle: EyeStyle
  eyeColor: string
  blushIntensity: number
  blushColor: string
  freckles: boolean
  mouthStyle: MouthStyle
  wingsEnabled: boolean
  wingColor: string
  hairId: string
  hairColor: string
  accessoryIds: string[]
  accessoryColor: string
  topId: string
  topColor: string
  bottomId: string
  bottomColor: string
  footwearId: string
  footwearColor: string
  containerStyle: AngelContainerStyle
}

export interface WardrobeItem {
  id: string
  label: string
  category: Exclude<AngelCategory, 'body' | 'stage'>
  modelUrl: string | null
  defaultColor: string
  supportsColor: boolean
  excludes?: string[]
}

export interface ColorPreset {
  id: string
  label: string
  hex: string
}

export const SKIN_TONE_PRESETS: ColorPreset[] = [
  { id: 'alabaster', label: 'alabaster', hex: '#fbe5d6' },
  { id: 'porcelain', label: 'porcelain', hex: '#f7dfd0' },
  { id: 'peach', label: 'peach', hex: '#f2c8b0' },
  { id: 'light-olive', label: 'light olive', hex: '#e2b996' },
  { id: 'warm-tan', label: 'warm tan', hex: '#d99e78' },
  { id: 'golden-bronze', label: 'golden bronze', hex: '#c58359' },
  { id: 'caramel', label: 'caramel', hex: '#b67852' },
  { id: 'chestnut', label: 'chestnut', hex: '#8c5537' },
  { id: 'espresso', label: 'espresso', hex: '#73462c' },
  { id: 'deep-umber', label: 'deep umber', hex: '#4b2b1b' },
]

export const EYE_COLOR_PRESETS: ColorPreset[] = [
  { id: 'dark-brown', label: 'dark brown', hex: '#1d1410' },
  { id: 'espresso', label: 'espresso', hex: '#3a261d' },
  { id: 'brown', label: 'brown', hex: '#633f28' },
  { id: 'amber', label: 'amber', hex: '#9c6626' },
  { id: 'hazel', label: 'hazel', hex: '#7a6f3f' },
  { id: 'green', label: 'green', hex: '#4e7350' },
  { id: 'blue', label: 'blue', hex: '#4a789c' },
  { id: 'gray', label: 'gray', hex: '#7d8a94' },
]

export const WING_COLOR_PRESETS: ColorPreset[] = [
  { id: 'white', label: 'white', hex: '#faf8f5' },
  { id: 'ivory', label: 'ivory', hex: '#f2e9d8' },
  { id: 'silver', label: 'silver', hex: '#cbd5e1' },
  { id: 'sky', label: 'sky', hex: '#b8d8eb' },
  { id: 'blush', label: 'blush', hex: '#f2c6d4' },
  { id: 'lilac', label: 'lilac', hex: '#d4adf0' },
  { id: 'gold', label: 'gold', hex: '#e8d08d' },
  { id: 'obsidian', label: 'obsidian', hex: '#23212a' },
]

export const HAIR_COLOR_PRESETS: ColorPreset[] = [
  { id: 'jet-black', label: 'jet black', hex: '#1f1d24' },
  { id: 'dark-brown', label: 'dark brown', hex: '#3b2820' },
  { id: 'chestnut', label: 'chestnut', hex: '#4a3228' },
  { id: 'auburn', label: 'auburn', hex: '#8b4a32' },
  { id: 'strawberry', label: 'strawberry', hex: '#d47a52' },
  { id: 'honey-blonde', label: 'honey blonde', hex: '#e6be78' },
  { id: 'cream-blonde', label: 'cream blonde', hex: '#f2e6c8' },
  { id: 'silver', label: 'silver', hex: '#d4dae4' },
  { id: 'pastel-pink', label: 'pastel pink', hex: '#f2b8cb' },
  { id: 'pastel-lilac', label: 'pastel lilac', hex: '#cbb6eb' },
]

export const ACCESSORY_COLOR_PRESETS: ColorPreset[] = [
  { id: 'gold', label: 'gold', hex: '#f2d85a' },
  { id: 'pastel-rose', label: 'pastel rose', hex: '#f3c2cf' },
  { id: 'pearl-silver', label: 'pearl silver', hex: '#e4e8f0' },
  { id: 'ivory', label: 'ivory', hex: '#f8f6f0' },
  { id: 'mint-tint', label: 'mint tint', hex: '#bdebe0' },
  { id: 'sky-tint', label: 'sky tint', hex: '#bfe0f5' },
  { id: 'lavender-tint', label: 'lavender tint', hex: '#dcc8f7' },
  { id: 'warm-taupe', label: 'warm taupe', hex: '#a89386' },
]

export const APPAREL_COLOR_PRESETS: ColorPreset[] = [
  // Neutrals
  { id: 'off-white', label: 'off-white', hex: '#f4f4f6' },
  { id: 'cream', label: 'cream', hex: '#efe5d2' },
  { id: 'ash-gray', label: 'ash gray', hex: '#8e94a0' },
  { id: 'charcoal', label: 'charcoal', hex: '#222128' },
  // Red (primary / pastel / grungy)
  { id: 'red', label: 'red', hex: '#d93b3b' },
  { id: 'pastel-coral', label: 'pastel coral', hex: '#f29b9b' },
  { id: 'oxblood', label: 'oxblood', hex: '#6e282d' },
  // Orange (primary / pastel / grungy)
  { id: 'orange', label: 'orange', hex: '#eb6b34' },
  { id: 'peach', label: 'peach', hex: '#f5b58a' },
  { id: 'rust', label: 'rust', hex: '#8c4527' },
  // Yellow (primary / pastel / grungy)
  { id: 'yellow', label: 'yellow', hex: '#eab938' },
  { id: 'butter', label: 'butter', hex: '#f5e898' },
  { id: 'mustard', label: 'mustard', hex: '#8f772c' },
  // Green (primary / pastel / grungy)
  { id: 'green', label: 'green', hex: '#3fa362' },
  { id: 'mint', label: 'mint', hex: '#a8e3c4' },
  { id: 'olive', label: 'olive', hex: '#3f4d3f' },
  // Blue (primary / pastel / grungy)
  { id: 'blue', label: 'blue', hex: '#3b7dd8' },
  { id: 'sky-blue', label: 'sky blue', hex: '#9ecbf2' },
  { id: 'slate-navy', label: 'slate navy', hex: '#424a68' },
  // Indigo (primary / pastel / grungy)
  { id: 'indigo', label: 'indigo', hex: '#4f46b8' },
  { id: 'periwinkle', label: 'periwinkle', hex: '#a6b0eb' },
  { id: 'dark-denim', label: 'dark denim', hex: '#2b3054' },
  // Violet (primary / pastel / grungy)
  { id: 'violet', label: 'violet', hex: '#8e4fd6' },
  { id: 'lavender', label: 'lavender', hex: '#cfaef2' },
  { id: 'plum', label: 'plum', hex: '#52345e' },
]

export const TOP_COLOR_PRESETS: ColorPreset[] = APPAREL_COLOR_PRESETS

export const BOTTOM_COLOR_PRESETS: ColorPreset[] = APPAREL_COLOR_PRESETS

export const FOOTWEAR_COLOR_PRESETS: ColorPreset[] = APPAREL_COLOR_PRESETS

export const SWATCH_PALETTE: string[] = [
  '#1f1d24',
  '#4a3228',
  '#e2f872',
  '#d4adf0',
  '#83d4d4',
  '#eb6b34',
  '#f2a2b8',
  '#f4f4f6',
  '#3f4d3f',
  '#424a68',
]

export const EYE_STYLES: { id: EyeStyle; label: string }[] = [
  { id: 'side-glance', label: 'side glance' },
  { id: 'forward', label: 'forward' },
  { id: 'happy', label: 'happy' },
  { id: 'wink', label: 'wink' },
  { id: 'starlight', label: 'starlight' },
]

export const MOUTH_STYLES: { id: MouthStyle; label: string }[] = [
  { id: 'smile', label: 'smile' },
  { id: 'pout', label: 'soft pout' },
  { id: 'grin', label: 'grin' },
]

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // Hair
  { id: 'none', label: 'bald', category: 'hair', modelUrl: null, defaultColor: '#1f1d24', supportsColor: false },
  { id: 'short-crop', label: 'short crop', category: 'hair', modelUrl: '/models/angel/hair/short-crop.glb?v=5', defaultColor: '#1f1d24', supportsColor: true },
  { id: 'long-bob', label: 'long bob', category: 'hair', modelUrl: '/models/angel/hair/long-bob.glb?v=5', defaultColor: '#4a3228', supportsColor: true },

  // Accessories
  { id: 'round-glasses', label: 'round glasses', category: 'accessories', modelUrl: '/models/angel/accessories/round-glasses.glb?v=5', defaultColor: '#a89386', supportsColor: true },
  { id: 'halo', label: 'halo', category: 'accessories', modelUrl: '/models/angel/accessories/halo.glb?v=5', defaultColor: '#f2d85a', supportsColor: true },

  // Tops
  { id: 'none', label: 'none', category: 'tops', modelUrl: null, defaultColor: '#f5b58a', supportsColor: false },
  { id: 'oversized-hoodie', label: 'hoodie', category: 'tops', modelUrl: '/models/angel/tops/oversized-hoodie.glb?v=5', defaultColor: '#f5b58a', supportsColor: true },
  { id: 'graphic-tee', label: 'tee', category: 'tops', modelUrl: '/models/angel/tops/graphic-tee.glb?v=5', defaultColor: '#f4f4f6', supportsColor: true },

  // Bottoms
  { id: 'none', label: 'none', category: 'bottoms', modelUrl: null, defaultColor: '#424a68', supportsColor: false },
  { id: 'athletic-shorts', label: 'shorts', category: 'bottoms', modelUrl: '/models/angel/bottoms/athletic-shorts.glb?v=5', defaultColor: '#424a68', supportsColor: true },
  { id: 'cargo-pants', label: 'cargo pants', category: 'bottoms', modelUrl: '/models/angel/bottoms/cargo-pants.glb?v=5', defaultColor: '#3f4d3f', supportsColor: true },

  // Footwear
  { id: 'none', label: 'barefoot', category: 'footwear', modelUrl: null, defaultColor: '#f4f4f6', supportsColor: false },
  { id: 'sneakers', label: 'sneakers', category: 'footwear', modelUrl: '/models/angel/footwear/sneakers.glb?v=5', defaultColor: '#f4f4f6', supportsColor: true },
  { id: 'slides', label: 'slides', category: 'footwear', modelUrl: '/models/angel/footwear/slides.glb?v=5', defaultColor: '#222128', supportsColor: true },
]

export const DEFAULT_ANGEL_CONFIG: AngelAvatarConfig = {
  skinTone: '#f2c8b0',
  eyeStyle: 'side-glance',
  eyeColor: '#3a261d',
  blushIntensity: 0.65,
  blushColor: '#ff8a9b',
  freckles: false,
  mouthStyle: 'smile',
  wingsEnabled: true,
  wingColor: '#faf8f5',
  hairId: 'none',
  hairColor: '#1f1d24',
  accessoryIds: [],
  accessoryColor: '#f2d85a',
  topId: 'none',
  topColor: '#f5b58a',
  bottomId: 'none',
  bottomColor: '#424a68',
  footwearId: 'none',
  footwearColor: '#f4f4f6',
  containerStyle: 'none',
}

export const ANGEL_AVATAR_STORAGE_KEY = 'trongngyn_angel_avatar'

export function getItemsByCategory(
  category: Exclude<AngelCategory, 'body' | 'stage'>
): WardrobeItem[] {
  return WARDROBE_ITEMS.filter((item) => item.category === category)
}

export function findWardrobeItem(
  category: Exclude<AngelCategory, 'body' | 'stage'>,
  id: string
): WardrobeItem | undefined {
  return WARDROBE_ITEMS.find((item) => item.category === category && item.id === id)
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
