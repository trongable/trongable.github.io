import type React from 'react'
import { useEffect, useRef } from 'react'
import type * as THREE from 'three'
import type { BioParagraphSegment } from '@/features/about/data/aboutData'
import type { BioLayoutMode, SocialUvRegion } from '@/features/about/data/bioLayoutMetrics'
import { buildBioCanvasTexture } from '@/features/about/scene/bioCanvasTexture'
import { BioUniformBag, syncBioTextureUniforms } from '@/features/about/shaders/bioTextUniforms'

interface UseBioTextTextureOptions {
  paragraphs: BioParagraphSegment[][]
  layoutMode: BioLayoutMode
  maxAnisotropy: number
  maxTextureSize: number
  uniforms: BioUniformBag
  matRef: React.RefObject<THREE.ShaderMaterial | null>
  reportContentBounds: (uvRect: [number, number, number, number]) => void
}

/**
 * Builds and disposes the offscreen bio CanvasTexture (re-rendering once Web fonts settle)
 * and keeps UV hit-test bounds refs synced without re-render churn.
 */
export function useBioTextTexture({
  paragraphs,
  layoutMode,
  maxAnisotropy,
  maxTextureSize,
  uniforms,
  matRef,
  reportContentBounds,
}: UseBioTextTextureOptions) {
  const linkUvRectRef = useRef<[number, number, number, number]>([0, 0, 0, 0])
  const contentUvRectRef = useRef<[number, number, number, number]>([0.1, 0.1, 0.9, 0.9])
  const socialRegionsRef = useRef<SocialUvRegion[]>([])
  const textureRef = useRef<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    let active = true

    const applyTexture = () => {
      if (!active) return
      const built = buildBioCanvasTexture(paragraphs, layoutMode, maxTextureSize)
      if (built.texture) {
        built.texture.anisotropy = maxAnisotropy
      }
      const prevTex = textureRef.current
      textureRef.current = built.texture
      linkUvRectRef.current = built.linkUvRect
      contentUvRectRef.current = built.contentUvRect
      socialRegionsRef.current = built.socialRegions
      reportContentBounds(built.contentUvRect)

      syncBioTextureUniforms(
        uniforms,
        built.texture,
        built.linkUvRect,
        built.contentUvRect,
        built.socialRegions
      )
      if (matRef.current?.uniforms) {
        syncBioTextureUniforms(
          matRef.current.uniforms,
          built.texture,
          built.linkUvRect,
          built.contentUvRect,
          built.socialRegions
        )
      }
      prevTex?.dispose()
    }

    applyTexture()

    if (typeof document !== 'undefined' && document.fonts) {
      const fontReady =
        typeof document.fonts.load === 'function'
          ? document.fonts.load('italic 400 37px "Newsreader"').then(() => document.fonts.ready)
          : document.fonts.ready
      fontReady.then(() => {
        if (active) applyTexture()
      })
    }

    return () => {
      active = false
      textureRef.current?.dispose()
      textureRef.current = null
    }
  }, [paragraphs, layoutMode, maxAnisotropy, maxTextureSize, uniforms, matRef, reportContentBounds])

  useEffect(() => {
    reportContentBounds(contentUvRectRef.current)
  }, [reportContentBounds])

  return {
    linkUvRectRef,
    socialRegionsRef,
  }
}
