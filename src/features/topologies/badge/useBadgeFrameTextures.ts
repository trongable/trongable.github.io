import type React from 'react'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { ANGEL_FRAMES, DCHC_FRAMES } from '@/features/topologies/badge/badgeConstants'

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
 * Resolves the flipbook or swap-frame URL list for a badge based on explicit props or label.
 */
export function resolveBadgeFrames(
  imageFrames: string[] | undefined,
  imageUrl: string | undefined,
  label: string
): string[] {
  if (imageFrames && imageFrames.length > 0) return imageFrames
  if (label === 'angel' || (imageUrl && imageUrl.includes('angel'))) return ANGEL_FRAMES
  if (label === 'dchc') return DCHC_FRAMES
  if (imageUrl) return [imageUrl]
  return []
}

/**
 * Scales `imgMesh` to match the loaded texture's aspect ratio while preserving
 * Angel's calibrated `0.39 x 0.69` silhouette.
 */
export function syncBadgeImageAspect(
  mesh: THREE.Mesh | null,
  tex: THREE.Texture | null | undefined
): void {
  if (!mesh || !tex) return
  const img = tex.image as { width?: number; height?: number } | undefined
  const iw = img?.width ?? 0
  const ih = img?.height ?? 0
  if (iw <= 0 || ih <= 0) {
    mesh.scale.set(1, 1, 1)
    return
  }
  const baseAspect = 0.39 / 0.69
  const texAspect = iw / ih
  if (Math.abs(texAspect - baseAspect) < 0.08) {
    mesh.scale.set(1, 1, 1)
    return
  }
  const targetW = texAspect >= 1 ? 0.58 : Math.min(0.48, 0.64 * texAspect)
  const targetH = targetW / texAspect
  mesh.scale.set(targetW / 0.39, targetH / 0.69, 1)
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
