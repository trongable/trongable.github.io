/**
 * In-place `useFrame` jitter and probe-sphere tinting helpers for `useBadgeAnimation`.
 */
import * as THREE from 'three'
import { pickRandomGlitchHex } from '@/features/topologies/badge/badgeTelemetry'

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
