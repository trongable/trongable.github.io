import * as THREE from 'three'
import {
  GalleryItem,
  MediaKind,
  computePanelSphericalAngles,
  computeSphericalPosition,
} from '@/features/gallery/data/galleryData'
import type { WallSlotSpec } from '@/features/gallery/data/galleryLayout'

const FLIGHT_DISTANCE = 2.15
const DEFAULT_FOV_DEG = 46

export interface TitleFlightTarget {
  localTargetY: number
  localTargetScale: number
}

/**
 * Computes world-unit dimensions for a curved media panel.
 * Videos use fixed 16:9; photos preserve aspect ratio at normalized height.
 */
export function computePanelDimensions(
  type: MediaKind,
  aspectRatio: number
): { panelWidth: number; panelHeight: number } {
  if (type === 'video') {
    return { panelWidth: 1.60, panelHeight: 0.90 }
  }
  const h = aspectRatio >= 1 ? 1.08 : 1.20
  const w = Math.round(h * aspectRatio * 100) / 100
  return { panelWidth: w, panelHeight: h }
}

/**
 * Computes the resting spherical position, inward-facing quaternion, and horizontal
 * curve radius for a panel in the Cerebro gallery chamber.
 */
export function computePanelSphereAnchor(
  item: GalleryItem,
  arcDegrees: number,
  sphereRadius: number,
  rowSeparation: number
): {
  initialPosition: THREE.Vector3
  initialQuaternion: THREE.Quaternion
  Rh: number
} {
  const { azimuthDeg, elevationDeg } = computePanelSphericalAngles(
    item,
    arcDegrees,
    sphereRadius,
    rowSeparation
  )
  const phiRad = THREE.MathUtils.degToRad(elevationDeg)
  const horizRadius = sphereRadius * Math.cos(phiRad)

  const pos = computeSphericalPosition(sphereRadius, azimuthDeg, elevationDeg)
  const dummy = new THREE.Object3D()
  dummy.position.copy(pos)
  dummy.lookAt(0, 0, 0)
  return {
    initialPosition: pos,
    initialQuaternion: dummy.quaternion.clone(),
    Rh: horizRadius,
  }
}

/**
 * Computes the Wall-of-Art spherical cell position, inward quaternion, and
 * object-cover UV scale for a given wall slot.
 */
export function computeWallSlotTransform(
  wallSlot: WallSlotSpec | undefined,
  wallRadius: number,
  initialPosition: THREE.Vector3,
  initialQuaternion: THREE.Quaternion,
  panelWidth: number,
  panelHeight: number
): {
  wallPosition: THREE.Vector3
  wallQuaternion: THREE.Quaternion
  coverUvScale: { x: number; y: number }
} {
  if (!wallSlot) {
    return {
      wallPosition: initialPosition,
      wallQuaternion: initialQuaternion,
      coverUvScale: { x: 1, y: 1 },
    }
  }
  const wPos = computeSphericalPosition(wallRadius, wallSlot.azimuthDeg, wallSlot.elevationDeg)
  const dummy = new THREE.Object3D()
  dummy.position.copy(wPos)
  dummy.lookAt(0, 0, 0)

  const phiRad = THREE.MathUtils.degToRad(wallSlot.elevationDeg)
  const cellAspect = Math.max(
    0.2,
    (wallSlot.cellHalfAzimDeg * Math.cos(phiRad)) / Math.max(0.1, wallSlot.cellHalfElevDeg)
  )
  const mediaAspect = panelWidth / panelHeight
  const uvScale =
    mediaAspect < cellAspect
      ? { x: 1.0, y: mediaAspect / cellAspect }
      : { x: cellAspect / mediaAspect, y: 1.0 }

  return {
    wallPosition: wPos,
    wallQuaternion: dummy.quaternion.clone(),
    coverUvScale: uvScale,
  }
}

/**
 * Computes the uniform scale factor that fits a panel into 90vw × 80vh
 * at the fly-in inspection distance (2.15 units). Pure scalar math (zero-allocation).
 */
export function computeFullScreenPanelScale(
  fovDeg: number,
  camAspect: number,
  panelWidth: number,
  panelHeight: number
): number {
  const fovYRad = THREE.MathUtils.degToRad(fovDeg || DEFAULT_FOV_DEG)
  const frustumHeight = 2 * FLIGHT_DISTANCE * Math.tan(fovYRad / 2)
  const frustumWidth = frustumHeight * camAspect

  const maxW = 0.90 * frustumWidth
  const maxH = 0.80 * frustumHeight

  const itemAspect = panelWidth / panelHeight
  let targetH = maxW / itemAspect
  if (targetH > maxH) {
    targetH = maxH
  }
  return targetH / panelHeight
}

/**
 * Computes the local Y offset and scale so the 3D panel title aligns seamlessly
 * with the 2D theater overlay caption at the end of fly-in (mutates `out` in place).
 */
export function computeTitleFlightLayout(
  fovDeg: number,
  camAspect: number,
  panelWidth: number,
  panelHeight: number,
  winW: number,
  winH: number,
  out: TitleFlightTarget
): void {
  const titleFovRad = THREE.MathUtils.degToRad(fovDeg || DEFAULT_FOV_DEG)
  const titleFrustumH = 2 * FLIGHT_DISTANCE * Math.tan(titleFovRad / 2)
  const titleItemAspect = panelWidth / panelHeight
  const titleFrustumW = titleFrustumH * camAspect
  const maxTitleW = 0.90 * titleFrustumW
  const maxTitleH = 0.80 * titleFrustumH
  let titleTargetH = maxTitleW / titleItemAspect
  if (titleTargetH > maxTitleH) titleTargetH = maxTitleH
  const safeFullScale = Math.max(0.01, titleTargetH / panelHeight)

  const pxToWorld = titleFrustumH / winH
  const isMd = winW >= 768
  const isSm = winW >= 640
  const targetFontPx = isMd ? 18 : 16
  const bottomPadPx = isMd ? 24 : 12
  const bottomOffsetPx = isSm ? bottomPadPx + 15 : bottomPadPx + 54
  const camTargetY = -titleFrustumH / 2 + (bottomOffsetPx + targetFontPx * 0.65) * pxToWorld

  out.localTargetY = camTargetY / safeFullScale
  out.localTargetScale = (targetFontPx * pxToWorld) / (0.082 * safeFullScale)
}
