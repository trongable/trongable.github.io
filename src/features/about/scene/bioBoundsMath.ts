/**
 * Pure frustum projection, UV hit-testing, and shader uniform sync helpers
 * for `GravitationalBioText`.
 */
import * as THREE from 'three'
import type { AboutBioParams } from '@/features/about/data/aboutTunerConfig'
import {
  BioLayoutMode,
  LAYOUT_METRICS,
  SocialUvRegion,
} from '@/features/about/scene/bioCanvasTexture'
import type { SkyExcludeRect } from '@/features/effects/glitchGenerators'

const ABOUT_REF_VIEWPORT_HEIGHT = 2 * Math.tan((46 * Math.PI) / 360) * 6.2

export function resolveBioPlaneLayout(
  cssWidth: number,
  cssHeight: number
): { layoutMode: BioLayoutMode; planeWidth: number; planeHeight: number } {
  const aspect = cssWidth / Math.max(1, cssHeight)
  const refViewportWidth = ABOUT_REF_VIEWPORT_HEIGHT * aspect

  const isMobilePortrait = cssWidth < 640 && cssHeight >= cssWidth
  const isMobileLandscape = cssHeight < 540 && cssWidth > cssHeight
  const layoutMode: BioLayoutMode = isMobilePortrait
    ? 'mobile-portrait'
    : isMobileLandscape
      ? 'mobile-landscape'
      : 'desktop'

  const metrics = LAYOUT_METRICS[layoutMode]
  const canvasAspectRatio = metrics.baseHeight / metrics.baseWidth

  let planeWidth: number
  if (layoutMode === 'mobile-portrait') {
    planeWidth = Math.min(refViewportWidth * 0.96, 3.2)
  } else if (layoutMode === 'mobile-landscape') {
    planeWidth = Math.min(refViewportWidth * 0.88, ABOUT_REF_VIEWPORT_HEIGHT * 1.65)
  } else {
    planeWidth = Math.min(refViewportWidth * 0.8, 5.6)
  }

  return {
    layoutMode,
    planeWidth,
    planeHeight: planeWidth * canvasAspectRatio,
  }
}

export interface BioBoundsProjectionInput {
  cssW: number
  cssH: number
  fovDeg: number
  camX: number
  camY: number
  camZ: number
  positionY: number
  positionZ: number
  planeWidth: number
  planeHeight: number
}

export interface BioUniformBag {
  [uniform: string]: THREE.IUniform<unknown>
  uMap: { value: THREE.Texture | null }
  uPrimaryColor: { value: THREE.Color }
  uHighlightColor: { value: THREE.Color }
  uSwellCenter: { value: THREE.Vector2 }
  uSwellStrength: { value: number }
  uSwellRadius: { value: number }
  uMaxBulge: { value: number }
  uRadialLensing: { value: number }
  uSwellRingOpacity: { value: number }
  uSwellGlowOpacity: { value: number }
  uTextSharpness: { value: number }
  uFlyProgress: { value: number }
  uGlobalOpacity: { value: number }
  uAspect: { value: number }
  uLinkUvRect: { value: THREE.Vector4 }
  uContentUvRect: { value: THREE.Vector4 }
  uBackdropStrength: { value: number }
  uSocialUvRect0: { value: THREE.Vector4 }
  uSocialUvRect1: { value: THREE.Vector4 }
  uSocialUvRect2: { value: THREE.Vector4 }
  uLinkHovered: { value: number }
  uHoveredSocialIndex: { value: number }
}

/** Checks whether `(u, v)` falls inside `[uMin, vMin, uMax, vMax]`. */
export function isUvInRect(u: number, v: number, rect: [number, number, number, number]): boolean {
  return u >= rect[0] && u <= rect[2] && v >= rect[1] && v <= rect[3]
}

/** Finds whether pointer UV `(u, v)` hovers the DCHC link or one of the social links. */
export function findBioHoverTarget(
  u: number,
  v: number,
  linkUvRect: [number, number, number, number],
  socialRegions: SocialUvRegion[]
): { overDchc: boolean; socialIdx: number } {
  const overDchc = isUvInRect(u, v, linkUvRect)
  let socialIdx = -1
  if (!overDchc) {
    for (let i = 0; i < socialRegions.length; i++) {
      if (isUvInRect(u, v, socialRegions[i].uvRect)) {
        socialIdx = i
        break
      }
    }
  }
  return { overDchc, socialIdx }
}

/**
 * Projects UV content bounds onto screen percentage coordinates for glitch exclusion.
 */
export function computeBioExcludeRect(
  uvRect: [number, number, number, number],
  input: BioBoundsProjectionInput
): SkyExcludeRect {
  const aspect = input.cssW / Math.max(1, input.cssH)
  const dist = Math.max(0.5, input.camZ - input.positionZ)
  const halfViewH = Math.tan((input.fovDeg * Math.PI) / 360) * dist
  const halfViewW = halfViewH * aspect

  const [uMin, vMin, uMax, vMax] = uvRect
  const worldLeft = (uMin - 0.5) * input.planeWidth - input.camX
  const worldRight = (uMax - 0.5) * input.planeWidth - input.camX
  const worldBottom = input.positionY + (vMin - 0.5) * input.planeHeight - input.camY
  const worldTop = input.positionY + (vMax - 0.5) * input.planeHeight - input.camY

  const padX = 2.5
  const padY = 3.0
  return {
    left: THREE.MathUtils.clamp((0.5 + worldLeft / (2 * halfViewW)) * 100 - padX, 0, 100),
    right: THREE.MathUtils.clamp((0.5 + worldRight / (2 * halfViewW)) * 100 + padX, 0, 100),
    top: THREE.MathUtils.clamp((0.5 - worldTop / (2 * halfViewH)) * 100 - padY, 0, 100),
    bottom: THREE.MathUtils.clamp((0.5 - worldBottom / (2 * halfViewH)) * 100 + padY, 0, 100),
  }
}

/** Returns true when any edge of `next` moved by >= 0.5% relative to `prev`. */
export function hasBioExcludeRectChanged(
  prev: SkyExcludeRect | null,
  next: SkyExcludeRect
): boolean {
  if (!prev) return true
  return (
    Math.abs(prev.top - next.top) >= 0.5 ||
    Math.abs(prev.left - next.left) >= 0.5 ||
    Math.abs(prev.right - next.right) >= 0.5 ||
    Math.abs(prev.bottom - next.bottom) >= 0.5
  )
}

/** Syncs texture and UV hit-rect uniforms onto a bio shader uniform bag. */
export function syncBioTextureUniforms(
  targetUniforms: THREE.ShaderMaterial['uniforms'],
  texture: THREE.Texture | null,
  linkUvRect: [number, number, number, number],
  contentUvRect: [number, number, number, number],
  socialRegions: SocialUvRegion[]
): void {
  targetUniforms.uMap.value = texture
  ;(targetUniforms.uLinkUvRect.value as THREE.Vector4).set(
    linkUvRect[0],
    linkUvRect[1],
    linkUvRect[2],
    linkUvRect[3]
  )
  ;(targetUniforms.uContentUvRect.value as THREE.Vector4).set(
    contentUvRect[0],
    contentUvRect[1],
    contentUvRect[2],
    contentUvRect[3]
  )
  const r0 = socialRegions[0]?.uvRect ?? [0, 0, 0, 0]
  const r1 = socialRegions[1]?.uvRect ?? [0, 0, 0, 0]
  const r2 = socialRegions[2]?.uvRect ?? [0, 0, 0, 0]
  ;(targetUniforms.uSocialUvRect0.value as THREE.Vector4).set(r0[0], r0[1], r0[2], r0[3])
  ;(targetUniforms.uSocialUvRect1.value as THREE.Vector4).set(r1[0], r1[1], r1[2], r1[3])
  ;(targetUniforms.uSocialUvRect2.value as THREE.Vector4).set(r2[0], r2[1], r2[2], r2[3])
}

/** Syncs theme colors, plane aspect, and tuner bio parameters onto a bio shader uniform bag. */
export function syncBioParamUniforms(
  targetUniforms: THREE.ShaderMaterial['uniforms'],
  primaryHex: string,
  highlightHex: string,
  aspect: number,
  params: AboutBioParams
): void {
  ;(targetUniforms.uPrimaryColor.value as THREE.Color).set(primaryHex)
  ;(targetUniforms.uHighlightColor.value as THREE.Color).set(highlightHex)
  targetUniforms.uAspect.value = aspect
  targetUniforms.uSwellRadius.value = params.swellRadius
  targetUniforms.uMaxBulge.value = params.swellBulge
  targetUniforms.uRadialLensing.value = params.swellLensing
  targetUniforms.uSwellRingOpacity.value = params.swellRingOpacity
  targetUniforms.uSwellGlowOpacity.value = params.swellGlowOpacity
  targetUniforms.uTextSharpness.value = params.textSharpness
}
