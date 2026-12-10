import type React from 'react'
import { useRef, useState, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { DistanceMetric, CoordFrame } from '@/context/DebugDistanceContext'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import { INITIAL_WIDTHS } from '@/features/topologies/badge/badgeConstants'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import type { TroikaTextHandle } from '@/utils/webglUtils'
import {
  TelemetryScratch,
  computeBadgeCameraDistance,
  syncTelemetryLabel,
  applyTextBadgeTint,
} from '@/features/topologies/badge/badgeTelemetry'
import { useBadgeFrameTextures } from '@/features/topologies/badge/useBadgeFrameTextures'
import {
  SwapImagePhase,
  applyProbeSphereTint,
  applyTextGroupJitter,
  resolveBadgeAlpha,
  syncImageDioramaFrame,
  syncSwapImageFrame,
  updateSwapPhase,
} from '@/features/topologies/badge/badgeFrameHelpers'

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

  const [displayLabel, setDisplayLabel] = useState(label)
  const [boxWidth, setBoxWidth] = useState<number>(
    () => INITIAL_WIDTHS[label] || label.length * 0.08 + 0.14
  )

  const baseBadgeColor = useMemo(() => new THREE.Color(primaryColorHex), [primaryColorHex])
  const highlightBadgeColor = useMemo(() => new THREE.Color(highlightColorHex), [highlightColorHex])
  const dimBadgeColor = useMemo(
    () => new THREE.Color(primaryColorHex).multiplyScalar(0.40),
    [primaryColorHex]
  )

  const worldPos = useRef(new THREE.Vector3())
  const telemetryScratch = useRef<TelemetryScratch>({
    viewPos: new THREE.Vector3(),
    originViewPos: new THREE.Vector3(),
    camDir: new THREE.Vector3(),
    toBadge: new THREE.Vector3(),
    lastDist: -1,
    lastX: -999,
    lastY: -999,
    lastZ: -999,
  })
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

  const swapUniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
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

  const handleSync = (troika: TroikaTextHandle) => {
    if (troika?.geometry?.boundingBox) {
      const { min, max } = troika.geometry.boundingBox
      const measured = max.x - min.x
      if (measured > 0) {
        setBoxWidth(measured + 0.12)
      }
    }
  }

  // Cyber glyph swaps on hover and during glitch
  useEffect(() => {
    if (isImageBadge || hasSwapImageFrames || effectiveShowDistance) return
    if (!isHovered && !isGlitching) {
      setDisplayLabel(label)
      return
    }

    const intervalTime = isGlitching ? 60 : 90
    const interval = setInterval(() => {
      if (isGlitching) {
        const count = Math.min(label.length, Math.floor(Math.random() * 3) + 1)
        setDisplayLabel(scrambleGlyphs(label, count))
      } else if (isHovered) {
        if (Math.random() < 0.30) {
          setDisplayLabel(label)
        } else {
          const count = label.length > 4 && Math.random() < 0.35 ? 2 : 1
          setDisplayLabel(scrambleGlyphs(label, count))
        }
      }
    }, intervalTime)

    return () => {
      clearInterval(interval)
      setDisplayLabel(label)
    }
  }, [isHovered, isGlitching, label, isImageBadge, hasSwapImageFrames, effectiveShowDistance])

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

    if (position !== undefined) {
      if (Array.isArray(position)) {
        itemGroupRef.current.position.set(position[0], position[1], position[2])
      } else {
        itemGroupRef.current.position.copy(position)
      }
    }

    itemGroupRef.current.getWorldPosition(worldPos.current)
    const distToCamera = computeBadgeCameraDistance(
      camera,
      worldPos.current,
      effectiveMetric,
      telemetryScratch.current
    )

    // Normalized depth: 1.0 = closest foreground (~3.6 units), 0.0 = furthest background (~8.4 units)
    const computedDepth = THREE.MathUtils.clamp((8.4 - distToCamera) / 4.8, 0, 1)
    const currentDepth = typeof normalizedDepth === 'number' ? normalizedDepth : computedDepth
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

    const alpha = resolveBadgeAlpha(opacity)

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
