import { DCHC_FRAMES } from '@/features/topologies/badge/badgeConstants'
import type { AngelContainerStyle } from '@/features/angel/AngelContainerContext'

/**
 * Canonical navigation items rendered by every 3D topology menu.
 */
export interface MenuItemConfig {
  label: string
  path: string
  kind?: 'text' | 'image' | 'marble'
  imageUrl?: string
  imageFrames?: string[]
  containerStyle?: AngelContainerStyle
  isExternal?: boolean
}

export const MENU_ITEMS: MenuItemConfig[] = [
  { label: 'about', path: '/about' },
  { label: 'marbles', path: '/marbles', kind: 'marble' },
  { label: 'gallery', path: '/gallery' },
  { label: 'more', path: '/more' },
  { label: 'angel', path: '/angel', imageUrl: '/images/angel.png' },
  {
    label: 'dchc',
    path: 'https://dc-hardcore.com',
    kind: 'text',
    imageFrames: DCHC_FRAMES,
    containerStyle: 'none',
    isExternal: true,
  },
]
