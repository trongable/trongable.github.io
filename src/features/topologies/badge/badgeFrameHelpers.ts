/**
 * In-place `useFrame` animation helpers for `useBadgeAnimation`.
 * Every helper mutates passed Three.js materials, meshes, scratch colors, and refs with zero allocations.
 */
import type React from 'react'
import * as THREE from 'three'
import type { TroikaTextHandle } from '@/utils/webglUtils'
import { pickRandomGlitchHex } from '@/features/topologies/badge/badgeTelemetry'
import { syncBadgeImageAspect } from '@/features/topologies/badge/useBadgeFrameTextures'

export type SwapImagePhase = 'idle' | 'hover-enter' | 'hover-hold' | 'hover-exit'

export interface SwapUniforms {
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

export function resolveBadgeAlpha(opacity: number | React.MutableRefObject<number>): number {
  if (typeof opacity === 'object' && opacity !== null && 'current' in opacity) {
    return (opacity as React.MutableRefObject<number>).current
  }
  return typeof opacity === 'number' ? opacity : 1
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
 * Applies strictly upright translation and scale shear distortion to `textGroup`.
 */
export function applyTextGroupJitter(
  textGroup: THREE.Group | null,
  isImageOrSwap: boolean,
  isGlitchedOrHovered: boolean,
  isGlitching: boolean,
  isHovered: boolean,
  reducedMotion: boolean
): void {
  if (!textGroup) return

  if (isImageOrSwap) {
    if (isGlitchedOrHovered && !reducedMotion) {
      textGroup.position.set(
        THREE.MathUtils.randFloatSpread(0.04),
        THREE.MathUtils.randFloatSpread(0.02),
        0
      )
    } else {
      textGroup.position.set(0, 0, 0)
    }
    textGroup.scale.set(1, 1, 1)
    return
  }

  if (isGlitching) {
    textGroup.position.set(
      THREE.MathUtils.randFloatSpread(0.19),
      THREE.MathUtils.randFloatSpread(0.08),
      0
    )
    textGroup.rotation.set(0, 0, 0)
    textGroup.scale.set(
      1 + THREE.MathUtils.randFloatSpread(0.75),
      1 + THREE.MathUtils.randFloatSpread(0.35),
      1
    )
    return
  }

  if (isHovered) {
    if (Math.random() > 0.30) {
      textGroup.position.set(
        THREE.MathUtils.randFloatSpread(0.038),
        THREE.MathUtils.randFloatSpread(0.016),
        0
      )
      textGroup.scale.set(
        1 + THREE.MathUtils.randFloatSpread(0.24),
        1 + THREE.MathUtils.randFloatSpread(0.10),
        1
      )
    } else {
      textGroup.position.set(0, 0, 0)
      textGroup.scale.set(1, 1, 1)
    }
    textGroup.rotation.set(0, 0, 0)
    return
  }

  textGroup.position.set(0, 0, 0)
  textGroup.rotation.set(0, 0, 0)
  textGroup.scale.set(1, 1, 1)
}

/**
 * Updates probe sphere telemetry fill and wireframe materials in place.
 */
export function applyProbeSphereTint(
  sphereMat: THREE.MeshBasicMaterial | null,
  sphereWireMat: THREE.MeshBasicMaterial | null,
  sphereColor: THREE.Color,
  sphereWireColor: THREE.Color,
  alpha: number,
  isHovered: boolean,
  isGlitchedOrHovered: boolean,
  highlightColorHex: string,
  dimBadgeColor: THREE.Color,
  baseBadgeColor: THREE.Color,
  currentDepth: number
): void {
  if (sphereMat) {
    if (isGlitchedOrHovered && Math.random() > 0.45) {
      sphereColor.set(pickRandomGlitchHex())
    } else if (isGlitchedOrHovered) {
      sphereColor.set(highlightColorHex)
    } else {
      sphereColor.lerpColors(dimBadgeColor, baseBadgeColor, currentDepth)
    }
    sphereMat.color.copy(sphereColor)
    sphereMat.opacity = alpha * (isHovered ? 0.65 : 0.35)
    sphereMat.transparent = true
    sphereMat.depthWrite = false
    sphereMat.depthTest = true
  }

  if (sphereWireMat) {
    sphereWireColor.set(isGlitchedOrHovered ? highlightColorHex : baseBadgeColor)
    sphereWireMat.color.copy(sphereWireColor)
    sphereWireMat.opacity = alpha * (isHovered ? 0.50 : 0.25)
    sphereWireMat.transparent = true
    sphereWireMat.depthWrite = false
    sphereWireMat.depthTest = true
  }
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

export interface DioramaMaterialRefs {
  imgMat: THREE.MeshBasicMaterial | null
  bgMat: THREE.MeshBasicMaterial | null
  floorMat: THREE.MeshBasicMaterial | null
  accentMat: THREE.MeshBasicMaterial | null
  glassMat: THREE.MeshBasicMaterial | null
  dioramaColor: THREE.Color
  floorColor: THREE.Color
  accentColor: THREE.Color
  glassColor: THREE.Color
}

/**
 * Advances Angel diorama flipbook frames (45ms unified rate) and updates container material tints.
 */
export function syncImageDioramaFrame(
  mats: DioramaMaterialRefs,
  imgMesh: THREE.Mesh | null,
  imageTextures: THREE.Texture[],
  frameTimerRef: React.MutableRefObject<number>,
  frameIndexRef: React.MutableRefObject<number>,
  wasGlitchedOrHoveredRef: React.MutableRefObject<boolean>,
  isGlitchedOrHovered: boolean,
  alpha: number,
  highlightColorHex: string,
  highlightBadgeColor: THREE.Color,
  dimBadgeColor: THREE.Color,
  baseBadgeColor: THREE.Color,
  currentDepth: number,
  delta: number
): void {
  if (isGlitchedOrHovered && imageTextures.length > 1) {
    frameTimerRef.current += delta
    if (frameTimerRef.current >= 0.045) {
      frameTimerRef.current = 0
      frameIndexRef.current = (frameIndexRef.current + 1) % imageTextures.length
      if (mats.imgMat && imageTextures[frameIndexRef.current]) {
        mats.imgMat.map = imageTextures[frameIndexRef.current]
        mats.imgMat.needsUpdate = true
        syncBadgeImageAspect(imgMesh, imageTextures[frameIndexRef.current])
      }
    }
  } else if (!isGlitchedOrHovered && wasGlitchedOrHoveredRef.current && imageTextures.length > 1) {
    const randomIndex = Math.floor(Math.random() * imageTextures.length)
    frameIndexRef.current = randomIndex
    frameTimerRef.current = 0
    if (mats.imgMat && imageTextures[randomIndex]) {
      mats.imgMat.map = imageTextures[randomIndex]
      mats.imgMat.needsUpdate = true
      syncBadgeImageAspect(imgMesh, imageTextures[randomIndex])
    }
  }
  wasGlitchedOrHoveredRef.current = isGlitchedOrHovered

  if (mats.imgMat) {
    mats.imgMat.opacity = alpha
    mats.imgMat.transparent = true
    mats.imgMat.depthWrite = false
    mats.imgMat.depthTest = true
    mats.imgMat.color.set(
      isGlitchedOrHovered && Math.random() > 0.45 ? pickRandomGlitchHex() : '#ffffff'
    )
  }

  if (isGlitchedOrHovered && Math.random() > 0.45) {
    mats.dioramaColor.set(pickRandomGlitchHex())
  } else if (isGlitchedOrHovered) {
    mats.dioramaColor.set(highlightColorHex)
  } else {
    mats.dioramaColor.lerpColors(dimBadgeColor, baseBadgeColor, currentDepth)
  }

  if (mats.bgMat) {
    mats.bgMat.opacity = alpha
    mats.bgMat.transparent = alpha < 0.99
    mats.bgMat.depthWrite = true
    mats.bgMat.depthTest = true
    mats.bgMat.color.copy(mats.dioramaColor)
  }

  if (mats.floorMat) {
    mats.floorColor.copy(mats.dioramaColor).multiplyScalar(0.78)
    mats.floorMat.opacity = alpha
    mats.floorMat.transparent = alpha < 0.99
    mats.floorMat.depthWrite = true
    mats.floorMat.depthTest = true
    mats.floorMat.color.copy(mats.floorColor)
  }

  if (mats.accentMat) {
    mats.accentColor.copy(isGlitchedOrHovered ? mats.dioramaColor : highlightBadgeColor)
    mats.accentMat.opacity = alpha
    mats.accentMat.transparent = alpha < 0.99
    mats.accentMat.depthWrite = false
    mats.accentMat.depthTest = true
    mats.accentMat.color.copy(mats.accentColor)
  }

  if (mats.glassMat) {
    mats.glassColor.copy(mats.dioramaColor)
    mats.glassMat.opacity = alpha * 0.16
    mats.glassMat.transparent = true
    mats.glassMat.depthWrite = false
    mats.glassMat.depthTest = true
    mats.glassMat.color.copy(mats.glassColor)
  }
}
