import type * as THREE from 'three'
import type { SocialLinkSpec } from '@/features/about/data/aboutData'

export interface SocialUvRegion {
  id: SocialLinkSpec['id']
  url: string
  uvRect: [number, number, number, number]
}

export interface BioTextureLayout {
  texture: THREE.CanvasTexture | null
  linkUvRect: [number, number, number, number]
  contentUvRect: [number, number, number, number]
  socialRegions: SocialUvRegion[]
}

export type BioLayoutMode = 'desktop' | 'mobile-portrait' | 'mobile-landscape'

export interface LayoutMetrics {
  baseWidth: number
  baseHeight: number
  targetWidth: number
  fontSize: number
  horizontalPad: number
  iconSize: number
  iconRowGap: number
  iconSpacing: number
}

export const LAYOUT_METRICS: Record<BioLayoutMode, LayoutMetrics> = {
  desktop: {
    baseWidth: 1600,
    baseHeight: 1080,
    targetWidth: 2880,
    fontSize: 36,
    horizontalPad: 72,
    iconSize: 82,
    iconRowGap: 84,
    iconSpacing: 195,
  },
  'mobile-portrait': {
    baseWidth: 1080,
    baseHeight: 1420,
    targetWidth: 2160,
    fontSize: 47,
    horizontalPad: 32,
    iconSize: 106,
    iconRowGap: 92,
    iconSpacing: 235,
  },
  'mobile-landscape': {
    baseWidth: 1860,
    baseHeight: 820,
    targetWidth: 2880,
    fontSize: 44,
    horizontalPad: 36,
    iconSize: 84,
    iconRowGap: 68,
    iconSpacing: 210,
  },
}
