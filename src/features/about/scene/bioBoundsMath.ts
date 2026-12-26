/**
 * Pure frustum projection and UV hit-testing math helpers for `GravitationalBioText`.
 */
import {
  BioLayoutMode,
  LAYOUT_METRICS,
  SocialUvRegion,
} from '@/features/about/data/bioLayoutMetrics'
import type { SkyExcludeRect } from '@/features/effects/glitchShapeGenerators'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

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
    left: clamp((0.5 + worldLeft / (2 * halfViewW)) * 100 - padX, 0, 100),
    right: clamp((0.5 + worldRight / (2 * halfViewW)) * 100 + padX, 0, 100),
    top: clamp((0.5 - worldTop / (2 * halfViewH)) * 100 - padY, 0, 100),
    bottom: clamp((0.5 - worldBottom / (2 * halfViewH)) * 100 + padY, 0, 100),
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
