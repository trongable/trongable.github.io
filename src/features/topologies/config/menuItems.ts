/**
 * Canonical navigation items rendered by every 3D topology menu.
 */
export interface MenuItemConfig {
  label: string
  path: string
  kind?: 'text' | 'image' | 'marble'
  imageUrl?: string
  isExternal?: boolean
}

export const MENU_ITEMS: MenuItemConfig[] = [
  { label: 'about', path: '/about' },
  { label: 'marbles', path: '/marbles', kind: 'marble' },
  { label: 'gallery', path: '/gallery' },
  { label: 'more', path: '/more' },
  { label: 'angel', path: '/angel', imageUrl: '/images/angel.png' },
  { label: 'dchc', path: 'https://dc-hardcore.com', isExternal: true },
]
