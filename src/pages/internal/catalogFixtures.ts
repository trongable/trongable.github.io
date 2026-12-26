import type { GalleryItem } from '@/features/gallery/data/galleryData'
import type { TunerDomainKey } from '@/features/tuner/tunerDomainMeta'

export const CATALOG_DOMAIN_OPTIONS: readonly { id: TunerDomainKey; label: string }[] = [
  { id: 'home', label: 'home' },
  { id: 'gallery', label: 'gallery' },
  { id: 'marbles', label: 'marbles' },
  { id: 'about', label: 'about' },
]

export const CATALOG_TERMINAL_COMMANDS = [
  { cmd: 'tuner / tuner toggle', desc: 'Toggle System Tuner HUD' },
  { cmd: 'tuner enable / tuner on', desc: 'Enable System Tuner HUD' },
  { cmd: 'tuner disable / tuner off', desc: 'Disable System Tuner HUD' },
  { cmd: 'ui-catalog', desc: 'Navigate to /ui-catalog' },
] as const

export const CATALOG_MOCK_SVG_ONE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#14131a"/><rect x="80" y="70" width="640" height="360" fill="none" stroke="#e2f872" stroke-width="2"/><text x="400" y="255" text-anchor="middle" fill="#e2f872" font-family="monospace" font-size="22">sample frame 01</text></svg>'
  )

const MOCK_SVG_TWO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#0c0b10"/><rect x="100" y="90" width="600" height="320" fill="none" stroke="#83d4d4" stroke-width="2"/><text x="400" y="255" text-anchor="middle" fill="#83d4d4" font-family="monospace" font-size="22">sample frame 02</text></svg>'
  )

export const CATALOG_MOCK_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'catalog-photo-1',
    type: 'photo',
    category: 'photography',
    title: 'sample frame 01',
    author: 'UI Catalog',
    imageUrl: CATALOG_MOCK_SVG_ONE,
    thumbnailUrl: CATALOG_MOCK_SVG_ONE,
    hqImageUrl: CATALOG_MOCK_SVG_ONE,
    aspectRatio: 16 / 10,
    azimuthDeg: 0,
    elevationDeg: 0,
    tier: 'middle',
    index: 0,
    indexInTier: 0,
    totalInTier: 2,
  },
  {
    id: 'catalog-photo-2',
    type: 'photo',
    category: 'photography',
    title: 'sample frame 02',
    author: 'UI Catalog',
    imageUrl: MOCK_SVG_TWO,
    thumbnailUrl: MOCK_SVG_TWO,
    hqImageUrl: MOCK_SVG_TWO,
    aspectRatio: 16 / 10,
    azimuthDeg: 18,
    elevationDeg: 0,
    tier: 'middle',
    index: 1,
    indexInTier: 1,
    totalInTier: 2,
  },
]
