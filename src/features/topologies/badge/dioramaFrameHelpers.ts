/**
 * In-place `useFrame` Angel diorama flipbook cycling and container tinting helpers.
 */
import type React from 'react'
import * as THREE from 'three'
import { pickRandomGlitchHex } from '@/features/topologies/badge/badgeTelemetry'
import { syncBadgeImageAspect } from '@/features/topologies/badge/swapImageHelpers'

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
