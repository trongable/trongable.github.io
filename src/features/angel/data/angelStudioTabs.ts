import type React from 'react'
import GlassesIcon from '~icons/lucide/glasses'
import PaletteIcon from '~icons/lucide/palette'
import ScissorsIcon from '~icons/lucide/scissors'
import ShirtIcon from '~icons/lucide/shirt'
import FaceIcon from '~icons/material-symbols/face'
import PantsIcon from '~icons/ph/pants'
import SneakerIcon from '~icons/ph/sneaker'
import type { AngelCategory } from '@/features/angel/data/angelCatalog'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'

export type CustomizeTabCategory = Exclude<AngelCategory, 'stage'> | 'theme'

export interface CustomizeTabMeta {
  id: CustomizeTabCategory
  label: string
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
}

export const CATEGORIES: CustomizeTabMeta[] = [
  { id: 'body', label: 'body', Icon: FaceIcon },
  { id: 'hair', label: 'hair', Icon: ScissorsIcon },
  { id: 'accessories', label: 'acc', Icon: GlassesIcon },
  { id: 'tops', label: 'tops', Icon: ShirtIcon },
  { id: 'bottoms', label: 'bottoms', Icon: PantsIcon },
  { id: 'footwear', label: 'shoes', Icon: SneakerIcon },
  { id: 'theme', label: 'palette', Icon: PaletteIcon },
]

export const TAB_FOCUS_MAP: Record<CustomizeTabCategory, CameraFocusPreset> = {
  body: 'full',
  hair: 'face',
  accessories: 'face',
  tops: 'torso',
  bottoms: 'bottoms',
  footwear: 'feet',
  theme: 'full',
}
