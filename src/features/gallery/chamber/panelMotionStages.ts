/**
 * In-place `useFrame` uniform, material, and 3D-to-2D title flight helpers
 * for `usePanelMotion`. Mutates passed Three.js objects/scratch structs with zero allocations.
 */
import * as THREE from 'three'
import type { TroikaTextHandle } from '@/utils/webglUtils'
import type { MediaKind } from '@/features/gallery/data/galleryData'
import {
  computeTitleFlightLayout,
  TitleFlightTarget,
} from '@/features/gallery/chamber/panelLayoutMath'

export interface PanelScreenUniforms {
  uMap: { value: THREE.Texture | null }
  uHasMap: { value: boolean }
  uOpacity: { value: number }
  uBrightness: { value: number }
  uBlurVec: { value: THREE.Vector2 }
  uUvScale: { value: THREE.Vector2 }
  uTvBlink: { value: number }
}

export interface PanelMaterialRefs {
  screenUniforms: PanelScreenUniforms
  screenMat: THREE.ShaderMaterial | null
  backingMat: THREE.MeshBasicMaterial | null
  borderMat: THREE.LineBasicMaterial | null
  reticleMat: THREE.LineBasicMaterial | null
  playRingMat: THREE.LineBasicMaterial | null
  playTriMat: THREE.LineBasicMaterial | null
}

export interface SyncPanelMaterialsOptions {
  panelOpacity: number
  panelBrightness: number
  blurX: number
  blurY: number
  uvScaleX: number
  uvScaleY: number
  tvBlink: number
  lastDepthWrite: boolean | null
  effectiveFocused: boolean
  isDimmed: boolean
  isSelected: boolean
  isWallMode: boolean
  focusReticles: boolean
  reticleOpacity: number
  fp: number
  delta: number
  itemType: MediaKind
  themeColorHex: string
  highlightColorHex: string
}

export interface SyncPanelMaterialsResult {
  nextDepthWrite: boolean
  nextReticleOpacity: number
}

/**
 * Syncs screen shader uniforms, `depthWrite`, border, corner reticles, and video play icon
 * opacity/colors in place. Writes updated `depthWrite` and `reticleOpacity` into `outResult`.
 */
export function syncPanelMaterialsAndUniforms(
  mats: PanelMaterialRefs,
  scratchThemeColor: THREE.Color,
  opts: SyncPanelMaterialsOptions,
  outResult: SyncPanelMaterialsResult
): void {
  const {
    panelOpacity,
    panelBrightness,
    blurX,
    blurY,
    uvScaleX,
    uvScaleY,
    tvBlink,
    lastDepthWrite,
    effectiveFocused,
    isDimmed,
    isSelected,
    isWallMode,
    focusReticles,
    reticleOpacity,
    fp,
    delta,
    itemType,
    themeColorHex,
    highlightColorHex,
  } = opts
  const nextDepthWrite = panelOpacity >= 0.98

  mats.screenUniforms.uOpacity.value = panelOpacity
  mats.screenUniforms.uBrightness.value = panelBrightness
  mats.screenUniforms.uBlurVec.value.set(blurX, blurY)
  mats.screenUniforms.uUvScale.value.set(uvScaleX, uvScaleY)
  mats.screenUniforms.uTvBlink.value = tvBlink

  const screenMat = mats.screenMat
  if (screenMat) {
    if (screenMat.uniforms) {
      if (screenMat.uniforms.uOpacity) screenMat.uniforms.uOpacity.value = panelOpacity
      if (screenMat.uniforms.uBrightness) screenMat.uniforms.uBrightness.value = panelBrightness
      if (screenMat.uniforms.uBlurVec) screenMat.uniforms.uBlurVec.value.set(blurX, blurY)
      if (screenMat.uniforms.uUvScale) screenMat.uniforms.uUvScale.value.set(uvScaleX, uvScaleY)
      if (screenMat.uniforms.uTvBlink) screenMat.uniforms.uTvBlink.value = tvBlink
    }
    if (lastDepthWrite !== nextDepthWrite) {
      screenMat.depthWrite = nextDepthWrite
    }
  }

  if (mats.backingMat) {
    mats.backingMat.opacity = panelOpacity
    if (lastDepthWrite !== nextDepthWrite) {
      mats.backingMat.depthWrite = nextDepthWrite
    }
  }

  const isHighlighted = effectiveFocused && !isDimmed
  if (mats.borderMat) {
    scratchThemeColor.set(isHighlighted ? highlightColorHex : themeColorHex)
    mats.borderMat.color.copy(scratchThemeColor)
    const baseBorderOpacity = isHighlighted ? 0.95 : 0.40
    mats.borderMat.opacity = isSelected ? 0.50 : baseBorderOpacity * panelOpacity
  }

  const targetReticleOp =
    focusReticles && isHighlighted && !isWallMode ? 0.95 * panelOpacity : 0.0
  const nextReticleOpacity = THREE.MathUtils.damp(reticleOpacity, targetReticleOp, 14, delta)
  if (mats.reticleMat) {
    scratchThemeColor.set(highlightColorHex)
    mats.reticleMat.color.copy(scratchThemeColor)
    mats.reticleMat.opacity = nextReticleOpacity
  }

  if (itemType === 'video') {
    const playIconFactor = Math.max(0, 1.0 - fp * 2) * tvBlink
    const playOpacity = (isHighlighted ? 1.0 : 0.65) * playIconFactor * panelOpacity
    scratchThemeColor.set(isHighlighted ? highlightColorHex : themeColorHex)
    if (mats.playRingMat) {
      mats.playRingMat.color.copy(scratchThemeColor)
      mats.playRingMat.opacity = playOpacity
    }
    if (mats.playTriMat) {
      mats.playTriMat.color.copy(scratchThemeColor)
      mats.playTriMat.opacity = playOpacity
    }
  }

  outResult.nextDepthWrite = nextDepthWrite
  outResult.nextReticleOpacity = nextReticleOpacity
}

export interface SyncPanelTitleFlightOptions {
  fp: number
  fovDeg: number
  camAspect: number
  panelWidth: number
  panelHeight: number
  panelCurveRadius: number
  curveFactor: number
  wallFactor: number
  panelOpacity: number
  isSelected: boolean
  isOverlayActive: boolean
  isHighlighted: boolean
  themeColorHex: string
  highlightColorHex: string
}

export interface TitleFlightSyncState {
  lastTitleResting: boolean
  lastTextCurve: number | null
  lastTextVisible: boolean | null
  lastTextOp: number
}

/**
 * Un-curves and scales the 3D panel title toward its 2D theater HUD anchor during flight,
 * mutating `titleGroup`, `textObj`, and `state` in place.
 */
export function syncPanelTitleFlight(
  titleGroup: THREE.Group | null,
  textObj: TroikaTextHandle | null,
  scratchTitleTarget: TitleFlightTarget,
  scratchThemeColor: THREE.Color,
  scratchHighlightColor: THREE.Color,
  state: TitleFlightSyncState,
  opts: SyncPanelTitleFlightOptions
): void {
  const {
    fp,
    fovDeg,
    camAspect,
    panelWidth,
    panelHeight,
    panelCurveRadius,
    curveFactor,
    wallFactor,
    panelOpacity,
    isSelected,
    isOverlayActive,
    isHighlighted,
    themeColorHex,
    highlightColorHex,
  } = opts
  const restingTitleY = -panelHeight / 2 - 0.10

  if (titleGroup?.position && titleGroup?.scale) {
    if (fp > 0.001) {
      state.lastTitleResting = false
      const winW = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1280
      const winH = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 800
      computeTitleFlightLayout(
        fovDeg,
        camAspect,
        panelWidth,
        panelHeight,
        winW,
        winH,
        scratchTitleTarget
      )
      titleGroup.position.set(
        0,
        THREE.MathUtils.lerp(restingTitleY, scratchTitleTarget.localTargetY, fp),
        0
      )
      const ts = THREE.MathUtils.lerp(1.0, scratchTitleTarget.localTargetScale, fp)
      titleGroup.scale.set(ts, ts, ts)
    } else if (!state.lastTitleResting) {
      state.lastTitleResting = true
      titleGroup.position.set(0, restingTitleY, 0)
      titleGroup.scale.set(1, 1, 1)
    }
  }

  if (!textObj) return

  if ('curveRadius' in textObj) {
    const nextCurve =
      curveFactor <= 0.001 ? 0 : panelCurveRadius / Math.max(0.05, curveFactor)
    if (state.lastTextCurve === null || Math.abs(nextCurve - state.lastTextCurve) > 0.001) {
      state.lastTextCurve = nextCurve
      textObj.curveRadius = nextCurve
    }
  }

  const nextTextVisible = !(isSelected && isOverlayActive)
  if (state.lastTextVisible !== nextTextVisible) {
    state.lastTextVisible = nextTextVisible
    textObj.visible = nextTextVisible
  }

  if (fp > 0.001) {
    scratchThemeColor.set(isHighlighted ? highlightColorHex : themeColorHex)
    scratchHighlightColor.set(highlightColorHex)
    scratchThemeColor.lerp(scratchHighlightColor, fp)
    textObj.color = scratchThemeColor
  }

  if (typeof textObj.fillOpacity === 'number') {
    const textBaseOpacity = isHighlighted ? 1.0 : 0.75
    const wallTitleFade = Math.max(0.0, 1.0 - wallFactor * 2.5)
    const nextOp = isSelected
      ? THREE.MathUtils.lerp(textBaseOpacity, 1.0, fp)
      : textBaseOpacity * panelOpacity * wallTitleFade
    if (Math.abs(nextOp - state.lastTextOp) > 0.002) {
      state.lastTextOp = nextOp
      textObj.fillOpacity = nextOp
    }
  }
}
