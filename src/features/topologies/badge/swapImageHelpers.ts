/**
 * Pure badge frame URL resolution, aspect scaling, and zero-allocation
 * swap-image (`dchc`) state-machine & uniform sync helpers.
 */
import type React from 'react'
import * as THREE from 'three'
import type { TroikaTextHandle } from '@/utils/troikaText'
import { ANGEL_FRAMES, DCHC_FRAMES } from '@/features/topologies/config/badgeAssets'

export type SwapImagePhase = 'idle' | 'hover-enter' | 'hover-hold' | 'hover-exit'

export interface SwapUniforms {
  [uniform: string]: THREE.IUniform<unknown>
  uMap: { value: THREE.Texture | null }
  uOpacity: { value: number }
  uColor: { value: THREE.Color }
  uGlitchOffset: { value: THREE.Vector2 }
  uGlitchIntensity: { value: number }
}

export interface SwapStateRefs {
  wasHoveredRef: React.MutableRefObject<boolean>
  wasSwapGlitchingRef: React.MutableRefObject<boolean>
  swapPhaseRef: React.MutableRefObject<SwapImagePhase>
  hoverTransitionTimerRef: React.MutableRefObject<number>
  persistedHoverIdxRef: React.MutableRefObject<number>
  frameTimerRef: React.MutableRefObject<number>
  frameIndexRef: React.MutableRefObject<number>
  chromaticTimerRef: React.MutableRefObject<number>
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
 * Advances the swap-image (`dchc`) hover-enter -> hover-hold -> hover-exit state machine
 * and returns whether the swap-image plane should be visible this frame.
 */
export function updateSwapPhase(
  refs: SwapStateRefs,
  hasSwapImageFrames: boolean,
  textureCount: number,
  isHovered: boolean,
  isGlitching: boolean,
  reducedMotion: boolean,
  delta: number
): boolean {
  if (hasSwapImageFrames && textureCount > 0) {
    if (isHovered && !refs.wasHoveredRef.current) {
      refs.persistedHoverIdxRef.current = Math.floor(Math.random() * textureCount)
      if (!reducedMotion) {
        refs.swapPhaseRef.current = 'hover-enter'
        refs.hoverTransitionTimerRef.current = 0.22
        refs.frameTimerRef.current = 0.06
      } else {
        refs.swapPhaseRef.current = 'hover-hold'
        refs.hoverTransitionTimerRef.current = 0
      }
    } else if (!isHovered && refs.wasHoveredRef.current) {
      if (!reducedMotion) {
        refs.swapPhaseRef.current = 'hover-exit'
        refs.hoverTransitionTimerRef.current = 0.22
        refs.frameTimerRef.current = 0.06
      } else {
        refs.swapPhaseRef.current = 'idle'
        refs.hoverTransitionTimerRef.current = 0
      }
    }
    refs.wasHoveredRef.current = isHovered

    if (refs.swapPhaseRef.current === 'hover-enter') {
      refs.hoverTransitionTimerRef.current -= delta
      if (refs.hoverTransitionTimerRef.current <= 0) {
        refs.swapPhaseRef.current = isHovered ? 'hover-hold' : 'hover-exit'
      }
    } else if (refs.swapPhaseRef.current === 'hover-exit') {
      refs.hoverTransitionTimerRef.current -= delta
      if (refs.hoverTransitionTimerRef.current <= 0) {
        refs.swapPhaseRef.current = 'idle'
      }
    }
  } else if (hasSwapImageFrames) {
    refs.swapPhaseRef.current = 'idle'
    refs.wasHoveredRef.current = isHovered
  }

  return hasSwapImageFrames && textureCount > 0 && (isGlitching || refs.swapPhaseRef.current !== 'idle')
}

/**
 * Advances swap-image textures and RGB aberration uniforms, and toggles mesh visibility.
 */
export function syncSwapImageFrame(
  refs: SwapStateRefs,
  showSwapImage: boolean,
  imageTextures: THREE.Texture[],
  swapUniforms: SwapUniforms,
  imgShaderMat: THREE.ShaderMaterial | null,
  imgMesh: THREE.Mesh | null,
  bgMesh: THREE.Mesh | null,
  textObj: TroikaTextHandle | null,
  alpha: number,
  isGlitching: boolean,
  reducedMotion: boolean,
  delta: number
): void {
  if (showSwapImage) {
    let activeSwapIdx = refs.persistedHoverIdxRef.current

    if (isGlitching && !reducedMotion) {
      // Global screen glitches cycle through DCHC_FRAMES more slowly (120ms per frame)
      if (!refs.wasSwapGlitchingRef.current) {
        refs.frameTimerRef.current = 0
        refs.frameIndexRef.current = (refs.frameIndexRef.current + 1) % imageTextures.length
      } else {
        refs.frameTimerRef.current += delta
        if (refs.frameTimerRef.current >= 0.12) {
          refs.frameTimerRef.current = 0
          refs.frameIndexRef.current = (refs.frameIndexRef.current + 1) % imageTextures.length
        }
      }
      refs.wasSwapGlitchingRef.current = true
      activeSwapIdx = refs.frameIndexRef.current
    } else {
      refs.wasSwapGlitchingRef.current = false
      if (refs.swapPhaseRef.current === 'hover-enter' || refs.swapPhaseRef.current === 'hover-exit') {
        refs.frameTimerRef.current += delta
        if (refs.frameTimerRef.current >= 0.055) {
          refs.frameTimerRef.current = 0
          refs.frameIndexRef.current = (refs.frameIndexRef.current + 1) % imageTextures.length
        }
        activeSwapIdx = refs.frameIndexRef.current
      } else {
        // Persisted hover hold: keep the chosen single image while jittering & splitting RGB
        activeSwapIdx = refs.persistedHoverIdxRef.current
        refs.frameIndexRef.current = activeSwapIdx
      }
    }

    const tex = imageTextures[activeSwapIdx] ?? imageTextures[0]
    if (tex) {
      swapUniforms.uMap.value = tex
      if (imgShaderMat?.uniforms) {
        imgShaderMat.uniforms.uMap.value = tex
      }
      syncBadgeImageAspect(imgMesh, tex)
    }

    swapUniforms.uOpacity.value = alpha
    swapUniforms.uColor.value.set('#ffffff')

    if (!reducedMotion) {
      refs.chromaticTimerRef.current += delta
      if (refs.chromaticTimerRef.current >= 0.045 || swapUniforms.uGlitchIntensity.value === 0) {
        refs.chromaticTimerRef.current = 0
        swapUniforms.uGlitchIntensity.value = 1.0
        swapUniforms.uGlitchOffset.value.set(
          THREE.MathUtils.randFloatSpread(0.055),
          THREE.MathUtils.randFloatSpread(0.024)
        )
      }
    } else {
      swapUniforms.uGlitchIntensity.value = 0
      swapUniforms.uGlitchOffset.value.set(0, 0)
    }

    if (imgShaderMat?.uniforms) {
      imgShaderMat.uniforms.uOpacity.value = swapUniforms.uOpacity.value
      imgShaderMat.uniforms.uColor.value.copy(swapUniforms.uColor.value)
      imgShaderMat.uniforms.uGlitchIntensity.value = swapUniforms.uGlitchIntensity.value
      imgShaderMat.uniforms.uGlitchOffset.value.copy(swapUniforms.uGlitchOffset.value)
    }
  } else {
    refs.wasSwapGlitchingRef.current = false
    swapUniforms.uGlitchIntensity.value = 0
    swapUniforms.uGlitchOffset.value.set(0, 0)
    if (imgShaderMat?.uniforms) {
      imgShaderMat.uniforms.uGlitchIntensity.value = 0
      imgShaderMat.uniforms.uGlitchOffset.value.set(0, 0)
    }
  }

  if (bgMesh) bgMesh.visible = !showSwapImage
  if (textObj) textObj.visible = !showSwapImage
  if (imgMesh) imgMesh.visible = showSwapImage
}
