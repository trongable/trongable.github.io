export {
  buildSkyExcludeClipPath,
  generateBlockyShape,
} from '@/features/effects/glitchShapeGenerators'
export type {
  GlitchShape,
  SkyExcludeRect,
  BlockyShapeOptions,
} from '@/features/effects/glitchShapeGenerators'

export interface GlitchBlock {
  id: string
  top: string
  left: string
  width: string
  height: string
  background: string
  mixBlendMode: 'difference' | 'screen' | 'normal' | 'exclusion'
  opacity: number
  transform: string
}

export interface GlitchSlice {
  id: string
  top: string
  height: string
  transform: string
  background: string
  mixBlendMode: 'difference' | 'screen' | 'normal'
}

export interface GlitchFrame {
  blocks: GlitchBlock[]
  slices: GlitchSlice[]
  showInversionFlash: boolean
  screenShiftX: number
}

export type LoadCurve = 'surge' | 'creep' | 'stepped' | 'linear'

export const GLITCH_MEMORY_IMAGES = [
  '/images/glitch/memory-01.jpg',
  '/images/glitch/memory-02.jpg',
  '/images/angel.png',
]

const LOAD_CURVES: readonly LoadCurve[] = [
  'surge',
  'creep',
  'stepped',
  'linear',
  'surge',
  'creep',
]

export function pickLoadCurve(): LoadCurve {
  return LOAD_CURVES[Math.floor(Math.random() * LOAD_CURVES.length)]
}

export function pickGlitchImage(images: readonly string[], probability: number): string | null {
  if (images.length === 0 || Math.random() >= probability) return null
  return images[Math.floor(Math.random() * images.length)]
}

const BLEND_MODES: Array<'difference' | 'screen' | 'normal' | 'exclusion'> = [
  'difference',
  'difference',
  'normal',
  'screen',
  'exclusion',
]

// Procedural texture generators for corrupted GPU VRAM
const TEXTURE_GENERATORS = [
  // High-frequency neon primary & dark barcode
  (primary: string) =>
    `repeating-linear-gradient(90deg, ${primary} 0px, ${primary} ${2 + Math.floor(Math.random() * 3)}px, #1c1b22 ${2 + Math.floor(Math.random() * 3)}px, #1c1b22 ${6 + Math.floor(Math.random() * 4)}px)`,
  // Cyan & hot magenta VRAM memory stripe
  () =>
    `repeating-linear-gradient(90deg, #00f0ff 0px, #00f0ff ${2 + Math.floor(Math.random() * 3)}px, #ff0055 ${2 + Math.floor(Math.random() * 3)}px, #ff0055 ${5 + Math.floor(Math.random() * 4)}px, #1c1b22 ${5 + Math.floor(Math.random() * 4)}px, #1c1b22 ${9 + Math.floor(Math.random() * 4)}px)`,
  // High-contrast black & white binary stream
  () =>
    `repeating-linear-gradient(90deg, #ffffff 0px, #ffffff ${1 + Math.floor(Math.random() * 3)}px, #000000 ${1 + Math.floor(Math.random() * 3)}px, #000000 ${4 + Math.floor(Math.random() * 4)}px)`,
  // Horizontal CRT scanline drop
  (primary: string) =>
    `repeating-linear-gradient(0deg, ${primary} 0px, ${primary} 2px, transparent 2px, transparent ${4 + Math.floor(Math.random() * 6)}px)`,
  (primary: string) => primary,
  () => '#ff0055',
  () => '#00f0ff',
  () => '#ffffff',
  () => '#1c1b22',
  // Micro checkerboard artifact tile
  (primary: string) =>
    `repeating-conic-gradient(${primary} 0% 25%, #1c1b22 0% 50%) 50% / ${6 + Math.floor(Math.random() * 12)}px ${6 + Math.floor(Math.random() * 12)}px`,
]

/**
 * Computes progressive load-in progress (0.0 to 1.0) based on randomized speed profile.
 */
export function computeLoadProgress(elapsed: number, duration: number, curve: LoadCurve): number {
  const linear = Math.min(Math.max(elapsed / duration, 0), 1.0)
  switch (curve) {
    case 'surge':
      return Math.pow(linear, 0.25)
    case 'creep':
      return Math.pow(linear, 2.6)
    case 'stepped':
      return Math.min(1.0, Math.floor(linear * 4) / 3)
    case 'linear':
    default:
      return linear
  }
}

/**
 * Generates a single randomized VRAM corruption frame with blocks and tear slices.
 */
export function generateRandomFrame(progress = 0.5, primaryColor = '#e2f872'): GlitchFrame {
  const baseCount = Math.floor(6 + progress * 18)
  const blockCount = baseCount + Math.floor(Math.random() * 6)
  const blocks: GlitchBlock[] = []

  for (let i = 0; i < blockCount; i++) {
    const texGen = TEXTURE_GENERATORS[Math.floor(Math.random() * TEXTURE_GENERATORS.length)]
    blocks.push({
      id: `block-${i}-${Math.random()}`,
      top: `${Math.floor(Math.random() * 88)}%`,
      left: `${Math.floor(Math.random() * 82)}%`,
      width: `${10 + Math.floor(Math.random() * 60)}%`,
      height: `${3 + Math.floor(Math.random() * 26)}%`,
      background: texGen(primaryColor),
      mixBlendMode: BLEND_MODES[Math.floor(Math.random() * BLEND_MODES.length)],
      opacity: 0.8 + Math.random() * 0.2,
      transform: `translateX(${Math.floor((Math.random() - 0.5) * 60)}px)`,
    })
  }

  const sliceCount = Math.floor(2 + progress * 4)
  const slices: GlitchSlice[] = []
  const sliceColors = [
    primaryColor,
    'rgba(0, 240, 255, 0.4)',
    'rgba(255, 0, 85, 0.35)',
    'rgba(255, 255, 255, 0.5)',
  ]

  for (let i = 0; i < sliceCount; i++) {
    slices.push({
      id: `slice-${i}-${Math.random()}`,
      top: `${Math.floor(Math.random() * 90)}%`,
      height: `${2 + Math.floor(Math.random() * 12)}%`,
      transform: `translateX(${Math.floor((Math.random() - 0.5) * 90)}px)`,
      background: sliceColors[Math.floor(Math.random() * sliceColors.length)],
      mixBlendMode: Math.random() > 0.5 ? 'difference' : 'screen',
    })
  }

  return {
    blocks,
    slices,
    showInversionFlash: progress > 0.35 && Math.random() > 0.45,
    screenShiftX: Math.floor((Math.random() - 0.5) * 16),
  }
}
