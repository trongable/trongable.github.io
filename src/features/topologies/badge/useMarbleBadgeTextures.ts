import type React from 'react'
import { useCallback, useEffect, useRef } from 'react'
import type * as THREE from 'three'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import { pickDistinctMarbleIndex } from '@/features/marbles/math/marbleGlitchMath'
import {
  configureMarbleTexture,
  OrnamentMarbleUniforms,
  resetMarbleGlitchUniforms,
  syncMarbleTextureUniforms,
} from '@/features/marbles/shaders/ornamentMarbleShader'
import {
  MARBLE_TEXTURE_MAX_DIM,
  loadMarbleTexture,
} from '@/features/marbles/loaders/marbleTextureLoader'
import { disposeMarbleTexture } from '@/features/marbles/loaders/marbleUploadQueue'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'

interface UseMarbleBadgeTexturesOptions {
  maxAnisotropy: number
  uniforms: OrnamentMarbleUniforms
  matRef: React.RefObject<THREE.ShaderMaterial | null>
  activeIndexRef: React.MutableRefObject<number>
  preEffectIndexRef: React.MutableRefObject<number>
  wasEffectActiveRef: React.MutableRefObject<boolean>
  frameTimerRef: React.MutableRefObject<number>
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>
  isGlitching: boolean
  isHovered: boolean
  isPaused: boolean
}

/**
 * Loads, caches, swaps, and explicitly disposes ornament marble textures for `MarbleBadge`.
 */
export function useMarbleBadgeTextures({
  maxAnisotropy,
  uniforms,
  matRef,
  activeIndexRef,
  preEffectIndexRef,
  wasEffectActiveRef,
  frameTimerRef,
  setActiveIndex,
  isGlitching,
  isHovered,
  isPaused,
}: UseMarbleBadgeTexturesOptions) {
  const marbleTexturesRef = useRef<(THREE.Texture | null)[]>(
    MARBLE_SPECS.map(() => null)
  )

  const applyMarbleTexture = useCallback(
    (idx: number) => {
      const spec = MARBLE_SPECS[idx] ?? MARBLE_SPECS[0]
      const tex = marbleTexturesRef.current[idx] ?? null
      syncMarbleTextureUniforms(uniforms, matRef.current, spec, tex)
    },
    [uniforms, matRef]
  )

  // Load all marble textures off-thread with concurrency cap and explicit GPU disposal
  useEffect(() => {
    let active = true
    const cancellations = MARBLE_SPECS.map((spec, idx) =>
      loadMarbleTexture(spec.imageUrl, {
        maxAnisotropy,
        configureTexture: configureMarbleTexture,
        priority: idx === activeIndexRef.current ? -1 : idx,
        maxDimension: MARBLE_TEXTURE_MAX_DIM,
        imageWidth: spec.imageWidth,
        imageHeight: spec.imageHeight,
        imageAspect: spec.imageAspect,
        onLoaded: (tex) => {
          if (!active) {
            disposeMarbleTexture(tex)
            return
          }
          marbleTexturesRef.current[idx] = tex
          if (idx === activeIndexRef.current) {
            applyMarbleTexture(idx)
          }
        },
      })
    )

    return () => {
      active = false
      cancellations.forEach((cancel) => cancel())
      marbleTexturesRef.current.forEach((tex) => disposeMarbleTexture(tex))
      marbleTexturesRef.current = MARBLE_SPECS.map(() => null)
    }
  }, [maxAnisotropy, applyMarbleTexture, activeIndexRef])

  // Swap marble image on glitch/hover start & settle onto a new resting marble on end
  useEffect(() => {
    const activeEffect = (isGlitching || isHovered) && !isPaused && !isReducedMotionEnabled()

    if (activeEffect && !wasEffectActiveRef.current) {
      preEffectIndexRef.current = activeIndexRef.current
      const nextIdx = pickDistinctMarbleIndex(activeIndexRef.current, MARBLE_SPECS.length)
      activeIndexRef.current = nextIdx
      setActiveIndex(nextIdx)
      applyMarbleTexture(nextIdx)
      frameTimerRef.current = 1.0
    } else if (!activeEffect && wasEffectActiveRef.current) {
      const restingIdx = pickDistinctMarbleIndex(preEffectIndexRef.current, MARBLE_SPECS.length)
      activeIndexRef.current = restingIdx
      setActiveIndex(restingIdx)
      applyMarbleTexture(restingIdx)
      resetMarbleGlitchUniforms(matRef.current)
    }

    wasEffectActiveRef.current = activeEffect
  }, [
    isGlitching,
    isHovered,
    isPaused,
    applyMarbleTexture,
    activeIndexRef,
    preEffectIndexRef,
    wasEffectActiveRef,
    frameTimerRef,
    setActiveIndex,
    matRef,
  ])

  return applyMarbleTexture
}
