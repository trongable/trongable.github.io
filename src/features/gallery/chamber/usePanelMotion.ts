import type React from 'react'
import { useRef, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import {
  applyPanelShape,
  CurvedPanelGeometries,
} from '@/features/gallery/chamber/panelGeometry'
import {
  FLIGHT_DISTANCE,
  computeFullScreenPanelScale,
  computePanelSurfaceBlur,
  TitleFlightTarget,
} from '@/features/gallery/chamber/panelLayoutMath'
import { CHAMBER_FOV_DEG } from '@/features/gallery/data/galleryLayout'
import type { TroikaTextHandle } from '@/utils/troikaText'
import type { PanelScreenUniforms } from '@/features/gallery/chamber/panelShader'
import {
  PanelMaterialRefs,
  SyncPanelMaterialsOptions,
  SyncPanelMaterialsResult,
  SyncPanelTitleFlightOptions,
  TitleFlightSyncState,
  syncPanelMaterialsAndUniforms,
  syncPanelTitleFlight,
} from '@/features/gallery/chamber/panelMotionStages'
import type { MediaKind } from '@/features/gallery/data/galleryCatalog'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'

const INTRO_DURATION_SEC = 0.40
const TV_BLINK_DURATION_SEC = 0.44

export interface PanelSceneRefs {
  groupRef: React.RefObject<THREE.Group | null>
  titleGroupRef: React.RefObject<THREE.Group | null>
  backingMatRef: React.RefObject<THREE.MeshBasicMaterial | null>
  borderMatRef: React.RefObject<THREE.LineBasicMaterial | null>
  reticleMatRef: React.RefObject<THREE.LineBasicMaterial | null>
  screenMatRef: React.RefObject<THREE.ShaderMaterial | null>
  playRingMatRef: React.RefObject<THREE.LineBasicMaterial | null>
  playTriMatRef: React.RefObject<THREE.LineBasicMaterial | null>
  textRef: React.RefObject<TroikaTextHandle | null>
  screenUniforms: PanelScreenUniforms
}

export interface PanelWallMotionSpec {
  isWallMode: boolean
  row: number
  col: number
  position: THREE.Vector3
  quaternion: THREE.Quaternion
  coverUvScale: { x: number; y: number }
}

interface UsePanelMotionOptions {
  itemIndex: number
  itemType: MediaKind
  panelWidth: number
  panelHeight: number
  panelCurveRadius: number
  sphereRadius: number
  initialPosition: THREE.Vector3
  initialQuaternion: THREE.Quaternion
  wall: PanelWallMotionSpec
  panelGeos: CurvedPanelGeometries
  isDimmed: boolean
  isSelected: boolean
  isOverlayActive: boolean
  isPaused: boolean
  effectiveFocused: boolean
  introCollapse: boolean
  scatterOnSelect: boolean
  ambientFloat: boolean
  focusReticles: boolean
  motionBlur: boolean
  thumbnailScale: number
  transitSpeed: number
  themeColorHex: string
  highlightColorHex: string
  refs: PanelSceneRefs
}

/**
 * Zero-allocation `useFrame` animation driver for `CurvedMediaPanel`:
 * handles snappy intro collapse, radial scatter fade-to-darkness, ambient float, focus zoom,
 * fly-to-center transit, seamless 3D-to-2D title flight, directional motion blur,
 * Wall of Art spherical cell morphing + CRT TV blink-on, and focus reticles.
 */
export function usePanelMotion({
  itemIndex,
  itemType,
  panelWidth,
  panelHeight,
  panelCurveRadius,
  sphereRadius,
  initialPosition,
  initialQuaternion,
  wall,
  panelGeos,
  isDimmed,
  isSelected,
  isOverlayActive,
  isPaused,
  effectiveFocused,
  introCollapse,
  scatterOnSelect,
  ambientFloat,
  focusReticles,
  motionBlur,
  thumbnailScale,
  transitSpeed,
  themeColorHex,
  highlightColorHex,
  refs,
}: UsePanelMotionOptions): { mountPosition: THREE.Vector3 } {
  const { isWallMode, row: wallRow, col: wallCol, position: wallPosition, quaternion: wallQuaternion, coverUvScale } = wall
  const {
    groupRef,
    titleGroupRef,
    backingMatRef,
    borderMatRef,
    reticleMatRef,
    screenMatRef,
    playRingMatRef,
    playTriMatRef,
    textRef,
    screenUniforms,
  } = refs
  const flightProgress = useRef(0)
  const wallProgress = useRef(0)
  const hoverScaleRef = useRef(1.0)
  const lastCurveFactorRef = useRef(1.0)
  const lastWallFactorRef = useRef(0.0)
  const tvBlinkClockRef = useRef(0)
  const wasWallModeRef = useRef(false)
  const lastDepthWriteRef = useRef<boolean | null>(null)
  const titleFlightStateRef = useRef<TitleFlightSyncState>({
    lastTitleResting: true,
    lastTextCurve: null,
    lastTextVisible: null,
    lastTextOp: -1,
  })
  const reducedMotionRef = useRef(isReducedMotionEnabled())
  const introExpand = useRef(reducedMotionRef.current || !introCollapse ? 0.0 : 1.0)
  const introElapsedRef = useRef(0)
  const scatterExpand = useRef(0.0)
  const reticleOpacity = useRef(0)
  const hasPrevLocalRef = useRef(false)
  const smoothBlurRef = useRef({ x: 0, y: 0 })
  const ambientClockRef = useRef(0)

  // Scratch vectors and colors (Zero-allocation in useFrame)
  const scratchCenterPos = useRef(new THREE.Vector3()).current
  const scratchRestOrWallPos = useRef(new THREE.Vector3()).current
  const scratchScatterPos = useRef(new THREE.Vector3()).current
  const scratchRestOrWallQuat = useRef(new THREE.Quaternion()).current
  const scratchLocalDir = useRef(new THREE.Vector3()).current
  const scratchPrevLocalDir = useRef(new THREE.Vector3()).current
  const scratchDeltaLocal = useRef(new THREE.Vector3()).current
  const scratchInvCamQuat = useRef(new THREE.Quaternion()).current
  const scratchInvPanelQuat = useRef(new THREE.Quaternion()).current
  const scratchThemeColor = useRef(new THREE.Color()).current
  const scratchHighlightColor = useRef(new THREE.Color()).current
  const scratchTargetBlur = useRef({ x: 0, y: 0 }).current
  const scratchTitleTarget = useRef<TitleFlightTarget>({ localTargetY: 0, localTargetScale: 1 }).current
  const scratchMaterialRefs = useRef<PanelMaterialRefs>({
    screenUniforms,
    screenMat: null,
    backingMat: null,
    borderMat: null,
    reticleMat: null,
    playRingMat: null,
    playTriMat: null,
  }).current
  const scratchMaterialsOpts = useRef<SyncPanelMaterialsOptions>({
    panelOpacity: 1,
    panelBrightness: 1,
    blurX: 0,
    blurY: 0,
    uvScaleX: 1,
    uvScaleY: 1,
    tvBlink: 1,
    lastDepthWrite: null,
    effectiveFocused: false,
    isDimmed: false,
    isSelected: false,
    isWallMode: false,
    focusReticles: false,
    reticleOpacity: 0,
    fp: 0,
    delta: 0,
    itemType,
    themeColorHex,
    highlightColorHex,
  }).current
  const scratchMaterialsResult = useRef<SyncPanelMaterialsResult>({
    nextDepthWrite: true,
    nextReticleOpacity: 0,
  }).current
  const scratchTitleFlightOpts = useRef<SyncPanelTitleFlightOptions>({
    fp: 0,
    fovDeg: CHAMBER_FOV_DEG,
    camAspect: 1,
    panelWidth,
    panelHeight,
    panelCurveRadius,
    curveFactor: 1,
    wallFactor: 0,
    panelOpacity: 1,
    isSelected: false,
    isOverlayActive: false,
    isHighlighted: false,
    themeColorHex,
    highlightColorHex,
  }).current

  useEffect(() => {
    lastCurveFactorRef.current = 1.0
    lastWallFactorRef.current = 0.0
  }, [panelGeos])

  useFrame(({ camera, viewport }, delta) => {
    const group = groupRef.current
    if (!group || isPaused) return

    const reducedMotion = reducedMotionRef.current

    // 1. Flight, wall-morph, intro collapse, and scatter progress
    const targetFlight = isSelected ? 1.0 : 0.0
    let fp = THREE.MathUtils.damp(flightProgress.current, targetFlight, transitSpeed, delta)
    if (isSelected && fp > 0.992) {
      fp = 1.0
    } else if (!isSelected && fp < 0.001) {
      fp = 0.0
    }
    flightProgress.current = fp

    if (isWallMode && !wasWallModeRef.current) {
      tvBlinkClockRef.current = 0
    }
    wasWallModeRef.current = isWallMode

    const targetWall = isWallMode && !isSelected ? 1.0 : 0.0
    let wp = reducedMotion
      ? targetWall
      : THREE.MathUtils.damp(wallProgress.current, targetWall, 14, delta)
    if (targetWall >= 1.0 && wp > 0.995) {
      wp = 1.0
    } else if (targetWall <= 0.0 && wp < 0.001) {
      wp = 0.0
    }
    wallProgress.current = wp

    const curveFactor = fp <= 0.001 ? 1.0 : fp >= 0.992 ? 0.0 : Math.max(0.0, 1.0 - fp)
    const wallFactor = wp
    if (
      Math.abs(curveFactor - lastCurveFactorRef.current) > 0.0005 ||
      Math.abs(wallFactor - lastWallFactorRef.current) > 0.0005
    ) {
      applyPanelShape(panelGeos, curveFactor, wallFactor)
      lastCurveFactorRef.current = curveFactor
      lastWallFactorRef.current = wallFactor
    }

    if (!introCollapse || reducedMotion || isSelected) {
      introExpand.current = 0.0
    } else if (introExpand.current > 0.001) {
      introElapsedRef.current = Math.min(
        INTRO_DURATION_SEC,
        introElapsedRef.current + Math.min(delta, 0.05)
      )
      const t = introElapsedRef.current / INTRO_DURATION_SEC
      introExpand.current = t >= 1 ? 0.0 : Math.pow(1 - t, 1.35)
    }

    const shouldScatter = isDimmed && !isSelected && scatterOnSelect && !reducedMotion
    scatterExpand.current = THREE.MathUtils.damp(
      scatterExpand.current,
      shouldScatter ? 1.0 : 0.0,
      6.0,
      delta
    )
    const ep = Math.max(introExpand.current, scatterExpand.current)

    // 2. Visibility management (keep scattering panels visible until faded into darkness)
    if (!scatterOnSelect || reducedMotion) {
      group.visible = !isDimmed || isSelected
    } else if (isDimmed && !isSelected) {
      group.visible = ep < 0.98
    } else {
      group.visible = true
    }

    // 3. Radial displacement + wall morph + ambient float + fly-to-center + frustum scale
    scratchRestOrWallPos.lerpVectors(initialPosition, wallPosition, wallFactor)
    scratchScatterPos.copy(scratchRestOrWallPos).multiplyScalar(1.0 + ep * 3.5)

    if (ambientFloat && !isSelected && !reducedMotion && ep < 0.5 && wallFactor < 0.5) {
      ambientClockRef.current += delta
      scratchScatterPos.y +=
        Math.sin(ambientClockRef.current * 1.1 + itemIndex * 0.7) *
        0.015 *
        (1.0 - ep) *
        (1.0 - wallFactor)
    }

    const persCam = camera as THREE.PerspectiveCamera
    const fovDeg = persCam.fov || CHAMBER_FOV_DEG
    const camAspect = persCam.aspect || (viewport ? viewport.aspect : 16 / 9)

    if (group.position && group.quaternion && group.scale) {
      scratchRestOrWallQuat.slerpQuaternions(initialQuaternion, wallQuaternion, wallFactor)
      if (fp > 0.001) {
        scratchCenterPos.set(0, 0, -FLIGHT_DISTANCE).applyMatrix4(camera.matrixWorld)
        group.position.lerpVectors(scratchScatterPos, scratchCenterPos, fp)
        group.quaternion.slerpQuaternions(scratchRestOrWallQuat, camera.quaternion, fp)
      } else {
        group.position.copy(scratchScatterPos)
        group.quaternion.copy(scratchRestOrWallQuat)
      }

      const fullScreenScale = computeFullScreenPanelScale(fovDeg, camAspect, panelWidth, panelHeight)
      hoverScaleRef.current = THREE.MathUtils.damp(
        hoverScaleRef.current,
        effectiveFocused && !isDimmed && !isWallMode ? 1.05 : 1.0,
        10,
        delta
      )
      const restingScale = THREE.MathUtils.lerp(
        hoverScaleRef.current * thumbnailScale,
        1.0,
        wallFactor
      )
      const targetScale = THREE.MathUtils.lerp(restingScale, fullScreenScale, fp)

      if (fp > 0.001) {
        group.scale.set(targetScale, targetScale, targetScale)
      } else {
        group.scale.x = THREE.MathUtils.damp(group.scale.x, targetScale, 10, delta)
        group.scale.y = THREE.MathUtils.damp(group.scale.y, targetScale, 10, delta)
        group.scale.z = THREE.MathUtils.damp(group.scale.z, targetScale, 10, delta)
      }
    }

    // 4. Opacity, directional motion blur, and CRT TV blink-on
    const introOpacity = 1.0 - THREE.MathUtils.smoothstep(introExpand.current, 0.72, 1.0)
    const scatterFade =
      isDimmed && !isSelected && scatterOnSelect && !reducedMotion
        ? 1.0 - THREE.MathUtils.smoothstep(scatterExpand.current, 0.05, 0.85)
        : 1.0
    const panelBrightness = isSelected ? 1.0 : scatterFade
    const panelOpacity = isSelected
      ? 1.0
      : !scatterOnSelect && isDimmed
        ? 0.0
        : Math.min(introOpacity, scatterFade)

    scratchInvCamQuat.copy(camera.quaternion).invert()
    scratchLocalDir.copy(initialPosition).normalize().applyQuaternion(scratchInvCamQuat)

    if (!hasPrevLocalRef.current || !motionBlur || isSelected || reducedMotion) {
      scratchPrevLocalDir.copy(scratchLocalDir)
      hasPrevLocalRef.current = true
      smoothBlurRef.current.x = 0
      smoothBlurRef.current.y = 0
    } else {
      scratchDeltaLocal.copy(scratchLocalDir).sub(scratchPrevLocalDir)
      scratchPrevLocalDir.copy(scratchLocalDir)
      scratchInvPanelQuat.copy(initialQuaternion).invert()
      scratchDeltaLocal.applyQuaternion(camera.quaternion).applyQuaternion(scratchInvPanelQuat)

      computePanelSurfaceBlur(
        scratchDeltaLocal,
        delta,
        panelWidth,
        panelHeight,
        sphereRadius,
        scratchTargetBlur
      )

      smoothBlurRef.current.x = THREE.MathUtils.damp(
        smoothBlurRef.current.x,
        scratchTargetBlur.x,
        22,
        delta
      )
      smoothBlurRef.current.y = THREE.MathUtils.damp(
        smoothBlurRef.current.y,
        scratchTargetBlur.y,
        22,
        delta
      )
      if (Math.abs(smoothBlurRef.current.x) < 0.002) smoothBlurRef.current.x = 0
      if (Math.abs(smoothBlurRef.current.y) < 0.002) smoothBlurRef.current.y = 0
    }

    let tvBlink = 1.0
    if (isWallMode && !isSelected) {
      if (reducedMotion) {
        tvBlink = 1.0
      } else {
        tvBlinkClockRef.current += Math.min(delta, 0.05)
        const staggerDelay = 0.06 + ((wallCol * 3 + wallRow * 5 + itemIndex) % 12) * 0.02
        const rawT = (tvBlinkClockRef.current - staggerDelay) / TV_BLINK_DURATION_SEC
        tvBlink = Math.max(0.0, Math.min(1.0, rawT))
      }
    }

    // 5. Sync screen shader uniforms, depthWrite, border, corner reticles, and video play icon
    scratchMaterialRefs.screenUniforms = screenUniforms
    scratchMaterialRefs.screenMat = screenMatRef.current
    scratchMaterialRefs.backingMat = backingMatRef.current
    scratchMaterialRefs.borderMat = borderMatRef.current
    scratchMaterialRefs.reticleMat = reticleMatRef.current
    scratchMaterialRefs.playRingMat = playRingMatRef.current
    scratchMaterialRefs.playTriMat = playTriMatRef.current

    scratchMaterialsOpts.panelOpacity = panelOpacity
    scratchMaterialsOpts.panelBrightness = panelBrightness
    scratchMaterialsOpts.blurX = smoothBlurRef.current.x
    scratchMaterialsOpts.blurY = smoothBlurRef.current.y
    scratchMaterialsOpts.uvScaleX = THREE.MathUtils.lerp(1.0, coverUvScale.x, wallFactor)
    scratchMaterialsOpts.uvScaleY = THREE.MathUtils.lerp(1.0, coverUvScale.y, wallFactor)
    scratchMaterialsOpts.tvBlink = tvBlink
    scratchMaterialsOpts.lastDepthWrite = lastDepthWriteRef.current
    scratchMaterialsOpts.effectiveFocused = effectiveFocused
    scratchMaterialsOpts.isDimmed = isDimmed
    scratchMaterialsOpts.isSelected = isSelected
    scratchMaterialsOpts.isWallMode = isWallMode
    scratchMaterialsOpts.focusReticles = focusReticles
    scratchMaterialsOpts.reticleOpacity = reticleOpacity.current
    scratchMaterialsOpts.fp = fp
    scratchMaterialsOpts.delta = delta
    scratchMaterialsOpts.itemType = itemType
    scratchMaterialsOpts.themeColorHex = themeColorHex
    scratchMaterialsOpts.highlightColorHex = highlightColorHex

    syncPanelMaterialsAndUniforms(
      scratchMaterialRefs,
      scratchThemeColor,
      scratchMaterialsOpts,
      scratchMaterialsResult
    )
    lastDepthWriteRef.current = scratchMaterialsResult.nextDepthWrite
    reticleOpacity.current = scratchMaterialsResult.nextReticleOpacity

    // 6. Seamless 3D-to-2D title flight: un-curve, match 2D HUD position/scale, and hand off cleanly
    scratchTitleFlightOpts.fp = fp
    scratchTitleFlightOpts.fovDeg = fovDeg
    scratchTitleFlightOpts.camAspect = camAspect
    scratchTitleFlightOpts.panelWidth = panelWidth
    scratchTitleFlightOpts.panelHeight = panelHeight
    scratchTitleFlightOpts.panelCurveRadius = panelCurveRadius
    scratchTitleFlightOpts.curveFactor = curveFactor
    scratchTitleFlightOpts.wallFactor = wallFactor
    scratchTitleFlightOpts.panelOpacity = panelOpacity
    scratchTitleFlightOpts.isSelected = isSelected
    scratchTitleFlightOpts.isOverlayActive = isOverlayActive
    scratchTitleFlightOpts.isHighlighted = effectiveFocused && !isDimmed
    scratchTitleFlightOpts.themeColorHex = themeColorHex
    scratchTitleFlightOpts.highlightColorHex = highlightColorHex

    syncPanelTitleFlight(
      titleGroupRef.current,
      textRef.current,
      scratchTitleTarget,
      scratchThemeColor,
      scratchHighlightColor,
      titleFlightStateRef.current,
      scratchTitleFlightOpts
    )
  })

  const mountPosition = useMemo(
    () =>
      introCollapse && !reducedMotionRef.current
        ? initialPosition.clone().multiplyScalar(4.5)
        : initialPosition,
    [initialPosition, introCollapse]
  )

  return { mountPosition }
}
