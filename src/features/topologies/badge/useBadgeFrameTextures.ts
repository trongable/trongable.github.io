import type React from 'react'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import {
  resolveBadgeFrames,
  syncBadgeImageAspect,
} from '@/features/topologies/badge/swapImageHelpers'

interface UseBadgeFrameTexturesOptions {
  label: string
  kind?: 'text' | 'image' | 'marble'
  imageUrl?: string
  imageFrames?: string[]
  imgMeshRef: React.RefObject<THREE.Mesh | null>
  imgMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  frameIndexRef: React.MutableRefObject<number>
}

/**
 * Loads, caches, aspect-syncs, and explicitly disposes `SRGBColorSpace` textures
 * for image and swap-image menu badges.
 */
export function useBadgeFrameTextures({
  label,
  kind,
  imageUrl,
  imageFrames,
  imgMeshRef,
  imgMaterialRef,
  frameIndexRef,
}: UseBadgeFrameTexturesOptions) {
  const isImageBadge =
    kind !== 'text' && Boolean(imageUrl || (imageFrames && imageFrames.length > 0))

  const resolvedFrames = useMemo(
    () => resolveBadgeFrames(imageFrames, imageUrl, label),
    [imageFrames, imageUrl, label]
  )
  const hasSwapImageFrames = !isImageBadge && resolvedFrames.length > 0

  const imageTextures = useMemo(() => {
    if (resolvedFrames.length === 0 || typeof window === 'undefined') return []
    const loader = new THREE.TextureLoader()
    const cache = new Map<string, THREE.Texture>()
    return resolvedFrames.map((src) => {
      const existing = cache.get(src)
      if (existing) return existing
      const tex = loader.load(src, (loaded) => {
        if (resolvedFrames[frameIndexRef.current] === src) {
          syncBadgeImageAspect(imgMeshRef.current, loaded)
          if (imgMaterialRef.current) {
            imgMaterialRef.current.needsUpdate = true
          }
        }
      })
      tex.colorSpace = THREE.SRGBColorSpace
      cache.set(src, tex)
      return tex
    })
  }, [resolvedFrames, frameIndexRef, imgMeshRef, imgMaterialRef])

  useEffect(() => {
    return () => {
      new Set(imageTextures).forEach((tex) => tex.dispose())
    }
  }, [imageTextures])

  return {
    isImageBadge,
    hasSwapImageFrames,
    imageTextures,
  }
}
