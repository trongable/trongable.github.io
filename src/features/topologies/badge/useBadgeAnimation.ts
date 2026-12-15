import type React from 'react'
import { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { DistanceMetric, CoordFrame } from '@/context/DebugDistanceContext'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import type { TroikaTextHandle } from '@/utils/troikaText'
import { resolveNumericOrRef } from '@/features/topologies/math/topologyHelpers'
import {
  applyTextBadgeTint,
  createTelemetryScratch,
  syncBadgeWorldPositionAndDepth,
  syncTelemetryLabel,
} from '@/features/topologies/badge/badgeTelemetry'
import { useBadgeFrameTextures } from '@/features/topologies/badge/useBadgeFrameTextures'
import { useTextScrambleLabel } from '@/features/topologies/badge/useTextScrambleLabel'
import {
  applyProbeSphereTint,
  applyTextGroupJitter,
} from '@/features/topologies/badge/badgeFrameHelpers'
import {
  SwapImagePhase,
  SwapUniforms,
  syncSwapImageFrame,
  updateSwapPhase,
} from '@/features/topologies/badge/swapImageHelpers'
import { syncImageDioramaFrame } from '@/features/topologies/badge/dioramaFrameHelpers'

interface UseBadgeAnimationOptions {
  label: string
  kind?: 'text' | 'image' | 'marble'
  imageUrl?: string
  imageFrames?: string[]
  position?: [number, number, number] | THREE.Vector3
  scale: number
  opacity: number | React.MutableRefObject<number>
  normalizedDepth?: number
  isHovered: boolean
  isGlitching: boolean
  primaryColorHex: string
  highlightColorHex: string
  effectiveShowDistance: boolean
  effectiveMetric: DistanceMetric
  effectiveShowCoords: boolean
  effectiveCoordFrame: CoordFrame
  vertexTag?: string
}

/**
 * Encapsulates zero-allocation `useFrame` badge transforms, telemetry HUD formatting,
 * 15-frame turntable flipbook cycling, glyph scrambling, and explicit WebGL disposal.
 */
export function useBadgeAnimation({
  label,
  kind,
  imageUrl,
  imageFrames,
  position,
  scale,
  opacity,
  normalizedDepth,
  isHovered,
  isGlitching,
  primaryColorHex,
  highlightColorHex,
  effectiveShowDistance,
  effectiveMetric,
  effectiveShowCoords,
  effectiveCoordFrame,
  vertexTag,
}: UseBadgeAnimationOptions) {
  const itemGroupRef = useRef<THREE.Group>(null)
  const textGroupRef = useRef<THREE.Group>(null)
  const bgMeshRef = useRef<THREE.Mesh>(null)
  const bgMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const floorMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const accentMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const glassMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const imgMeshRef = useRef<THREE.Mesh>(null)
  const imgMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const imgShaderMaterialRef = useRef<THREE.ShaderMaterial>(null)
  const sphereMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const sphereWireMaterialRef = useRef<THREE.MeshBasicMaterial>(null)
  const textRef = useRef<TroikaTextHandle>(null)
  const distTextRef = useRef<TroikaTextHandle>(null)

  const sphereColor = useRef(new THREE.Color())
  const sphereWireColor = useRef(new THREE.Color())
  const distTimerRef = useRef(0)

  const baseBadgeColor = useMemo(() => new THREE.Color(primaryColorHex), [primaryColorHex])
  const highlightBadgeColor = useMemo(() => new THREE.Color(highlightColorHex), [highlightColorHex])
  const dimBadgeColor = useMemo(
    () => new THREE.Color(primaryColorHex).multiplyScalar(0.40),
    [primaryColorHex]
  )

  const worldPos = useRef(new THREE.Vector3())
  const telemetryScratch = useRef(createTelemetryScratch())
  const dioramaColor = useRef(new THREE.Color())
  const floorColor = useRef(new THREE.Color())
  const accentColor = useRef(new THREE.Color())
  const glassColor = useRef(new THREE.Color())
  const frameIndexRef = useRef(0)
  const frameTimerRef = useRef(0)
  const chromaticTimerRef = useRef(0)
  const wasGlitchedOrHoveredRef = useRef(false)
  const wasHoveredRef = useRef(false)
  const wasSwapGlitchingRef = useRef(false)
  const swapPhaseRef = useRef<SwapImagePhase>('idle')
  const hoverTransitionTimerRef = useRef(0)
  const persistedHoverIdxRef = useRef(0)

  const swapUniforms = useMemo<SwapUniforms>(
    () => ({
      uMap: { value: null },
      uOpacity: { value: 1.0 },
      uColor: { value: new THREE.Color('#ffffff') },
      uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      uGlitchIntensity: { value: 0 },
    }),
    []
  )

  const { isImageBadge, hasSwapImageFrames, imageTextures } = useBadgeFrameTextures({
    label,
    kind,
    imageUrl,
    imageFrames,
    imgMeshRef,
    imgMaterialRef,
    frameIndexRef,
  })

  const { displayLabel, boxWidth, handleSync } = useTextScrambleLabel(
    label,
    !isImageBadge && !hasSwapImageFrames && !effectiveShowDistance,
    isHovered,
    isGlitching
  )

  // Explicit WebGL material disposal (captured on commit so mode/branch toggles dispose the unmounted instance)
  useEffect(() => {
    const bgMat = bgMaterialRef.current
    const floorMat = floorMaterialRef.current
    const accentMat = accentMaterialRef.current
    const glassMat = glassMaterialRef.current
    const imgMat = imgMaterialRef.current
    const imgShaderMat = imgShaderMaterialRef.current
    const sphereMat = sphereMaterialRef.current
    const sphereWireMat = sphereWireMaterialRef.current
    return () => {
      bgMat?.dispose()
      floorMat?.dispose()
      accentMat?.dispose()
      glassMat?.dispose()
      imgMat?.dispose()
      imgShaderMat?.dispose()
      sphereMat?.dispose()
      sphereWireMat?.dispose()
    }
  }, [effectiveShowDistance, isImageBadge, hasSwapImageFrames])

  const swapStateRefs = useMemo(
    () => ({
      wasHoveredRef,
      wasSwapGlitchingRef,
      swapPhaseRef,
      hoverTransitionTimerRef,
      persistedHoverIdxRef,
      frameTimerRef,
      frameIndexRef,
      chromaticTimerRef,
    }),
    []
  )

  const dioramaMaterialsScratch = useRef({
    imgMat: null as THREE.MeshBasicMaterial | null,
    bgMat: null as THREE.MeshBasicMaterial | null,
    floorMat: null as THREE.MeshBasicMaterial | null,
    accentMat: null as THREE.MeshBasicMaterial | null,
    glassMat: null as THREE.MeshBasicMaterial | null,
    dioramaColor: dioramaColor.current,
    floorColor: floorColor.current,
    accentColor: accentColor.current,
    glassColor: glassColor.current,
  }).current

  useFrame(({ camera }, delta) => {
    if (!itemGroupRef.current) return

    const { distToCamera, currentDepth } = syncBadgeWorldPositionAndDepth(
      itemGroupRef.current,
      position,
      camera,
      effectiveMetric,
      normalizedDepth,
      worldPos.current,
      telemetryScratch.current
    )
    const reducedMotion = isReducedMotionEnabled()

    const showSwapImage = updateSwapPhase(
      swapStateRefs,
      hasSwapImageFrames,
      imageTextures.length,
      isHovered,
      isGlitching,
      reducedMotion,
      delta
    )

    const isGlitchedOrHovered = isGlitching || isHovered
    const hoverScaleMult =
      (isImageBadge || showSwapImage || effectiveShowDistance) &&
      (isGlitchedOrHovered || showSwapImage)
        ? 1.12
        : 1.0
    // Pure optical perspective scaling; Angel image badge is scaled to 75% base size
    const imageBaseScale = isImageBadge ? 0.75 : 1.0
    itemGroupRef.current.scale.setScalar(scale * imageBaseScale * hoverScaleMult)
    itemGroupRef.current.renderOrder = Math.round(currentDepth * 100)

    // Real-time debug distance telemetry update (throttled ~16 Hz, delta >= 0.01)
    if (effectiveShowDistance && distTextRef.current) {
      distTimerRef.current += delta
      if (distTimerRef.current >= 0.06) {
        distTimerRef.current = 0
        syncTelemetryLabel(
          distTextRef.current,
          camera,
          worldPos.current,
          distToCamera,
          effectiveMetric,
          effectiveShowCoords,
          effectiveCoordFrame,
          vertexTag,
          telemetryScratch.current
        )
      }
    }

    applyTextGroupJitter(
      textGroupRef.current,
      isImageBadge || showSwapImage,
      isGlitchedOrHovered || showSwapImage,
      isGlitching,
      isHovered,
      reducedMotion
    )

    const alpha = resolveNumericOrRef(opacity)

    if (effectiveShowDistance) {
      applyProbeSphereTint(
        sphereMaterialRef.current,
        sphereWireMaterialRef.current,
        sphereColor.current,
        sphereWireColor.current,
        alpha,
        isHovered,
        isGlitchedOrHovered,
        highlightColorHex,
        dimBadgeColor,
        baseBadgeColor,
        currentDepth
      )
      return
    }

    if (hasSwapImageFrames) {
      syncSwapImageFrame(
        swapStateRefs,
        showSwapImage,
        imageTextures,
        swapUniforms,
        imgShaderMaterialRef.current,
        imgMeshRef.current,
        bgMeshRef.current,
        textRef.current,
        alpha,
        isGlitching,
        reducedMotion,
        delta
      )
      if (showSwapImage) return
    }

    if (isImageBadge) {
      dioramaMaterialsScratch.imgMat = imgMaterialRef.current
      dioramaMaterialsScratch.bgMat = bgMaterialRef.current
      dioramaMaterialsScratch.floorMat = floorMaterialRef.current
      dioramaMaterialsScratch.accentMat = accentMaterialRef.current
      dioramaMaterialsScratch.glassMat = glassMaterialRef.current
      syncImageDioramaFrame(
        dioramaMaterialsScratch,
        imgMeshRef.current,
        imageTextures,
        frameTimerRef,
        frameIndexRef,
        wasGlitchedOrHoveredRef,
        isGlitchedOrHovered,
        alpha,
        highlightColorHex,
        highlightBadgeColor,
        dimBadgeColor,
        baseBadgeColor,
        currentDepth,
        delta
      )
      return
    }

    if (bgMaterialRef.current) {
      applyTextBadgeTint(
        bgMaterialRef.current,
        alpha,
        isGlitching,
        isHovered,
        highlightColorHex,
        dimBadgeColor,
        baseBadgeColor,
        currentDepth
      )
    }

    if (textRef.current) {
      textRef.current.fillOpacity = alpha
      if (textRef.current.color !== '#1c1b22') {
        textRef.current.color = '#1c1b22'
      }
      const mat = textRef.current._derivedMaterial || textRef.current.material
      if (mat && mat.toneMapped !== false) {
        mat.toneMapped = false
      }
    }
  })

  return {
    itemGroupRef,
    textGroupRef,
    bgMeshRef,
    bgMaterialRef,
    floorMaterialRef,
    accentMaterialRef,
    glassMaterialRef,
    imgMeshRef,
    imgMaterialRef,
    imgShaderMaterialRef,
    swapUniforms,
    sphereMaterialRef,
    sphereWireMaterialRef,
    textRef,
    distTextRef,
    displayLabel,
    boxWidth,
    isImageBadge,
    hasSwapImageFrames,
    imageTextures,
    handleSync,
  }
}
