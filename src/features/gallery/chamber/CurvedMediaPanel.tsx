import React, { useRef, useState, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { ThreeEvent, useThree } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { useTheme } from '@/context/ThemeContext'
import { GalleryItem } from '@/features/gallery/data/galleryData'
import type { WallSlotSpec } from '@/features/gallery/data/galleryLayout'
import { DEFAULT_GALLERY_CHAMBER_PARAMS } from '@/features/gallery/data/galleryTunerConfig'
import {
  SCREEN_VERTEX_SHADER,
  SCREEN_FRAGMENT_SHADER,
} from '@/features/gallery/chamber/panelShader'
import { buildCurvedPanelGeometries } from '@/features/gallery/chamber/panelGeometry'
import type { TroikaTextHandle } from '@/utils/webglUtils'
import {
  computePanelDimensions,
  computePanelSphereAnchor,
  computeWallSlotTransform,
} from '@/features/gallery/chamber/panelLayoutMath'
import { usePanelTexture } from '@/features/gallery/chamber/usePanelTexture'
import { usePanelTitleScramble } from '@/features/gallery/chamber/usePanelTitleScramble'
import { usePanelMotion } from '@/features/gallery/chamber/usePanelMotion'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'

export interface CurvedMediaPanelProps {
  video: GalleryItem
  isDimmed?: boolean
  isSelected?: boolean
  isOverlayActive?: boolean
  isPaused?: boolean
  isFocused?: boolean
  onHoverChange?: (id: string, hovered: boolean) => void
  introCollapse?: boolean
  scatterOnSelect?: boolean
  ambientFloat?: boolean
  focusReticles?: boolean
  motionBlur?: boolean
  thumbnailScale?: number
  transitSpeed?: number
  sphereRadius?: number
  arcDegrees?: number
  rowSeparation?: number
  isWallMode?: boolean
  wallSlot?: WallSlotSpec
  onSelect: (item: GalleryItem) => void
}

export type CurvedVideoPanelProps = CurvedMediaPanelProps

export const CurvedMediaPanel: React.FC<CurvedMediaPanelProps> = ({
  video,
  isDimmed = false,
  isSelected = false,
  isOverlayActive = false,
  isPaused = false,
  isFocused,
  onHoverChange,
  introCollapse = DEFAULT_GALLERY_CHAMBER_PARAMS.introCollapse,
  scatterOnSelect = DEFAULT_GALLERY_CHAMBER_PARAMS.scatterOnSelect,
  ambientFloat = DEFAULT_GALLERY_CHAMBER_PARAMS.ambientFloat,
  focusReticles = DEFAULT_GALLERY_CHAMBER_PARAMS.focusReticles,
  motionBlur = DEFAULT_GALLERY_CHAMBER_PARAMS.motionBlur,
  thumbnailScale = DEFAULT_GALLERY_CHAMBER_PARAMS.thumbnailScale,
  transitSpeed = DEFAULT_GALLERY_CHAMBER_PARAMS.transitSpeed,
  sphereRadius = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius,
  arcDegrees = DEFAULT_GALLERY_CHAMBER_PARAMS.arcDegrees,
  rowSeparation = DEFAULT_GALLERY_CHAMBER_PARAMS.rowSeparation,
  isWallMode = false,
  wallSlot,
  onSelect,
}) => {
  const { currentTheme } = useTheme()
  const { gl } = useThree()
  const maxAnisotropy = getClampedMaxAnisotropy(gl)
  const themeColorHex = currentTheme.primary
  const highlightColorHex = currentTheme.highlight

  const groupRef = useRef<THREE.Group>(null)
  const titleGroupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const backingMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const borderMatRef = useRef<THREE.LineBasicMaterial>(null)
  const reticleMatRef = useRef<THREE.LineBasicMaterial>(null)
  const screenMatRef = useRef<THREE.ShaderMaterial>(null)
  const playRingMatRef = useRef<THREE.LineBasicMaterial>(null)
  const playTriMatRef = useRef<THREE.LineBasicMaterial>(null)
  const textRef = useRef<TroikaTextHandle | null>(null)

  const [isHovered, setIsHovered] = useState(false)
  const effectiveFocused = typeof isFocused === 'boolean' ? isFocused : isHovered

  const screenUniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uHasMap: { value: false },
      uOpacity: { value: 1.0 },
      uBrightness: { value: 1.0 },
      uBlurVec: { value: new THREE.Vector2(0, 0) },
      uUvScale: { value: new THREE.Vector2(1, 1) },
      uTvBlink: { value: 1.0 },
      uThemePrimary: { value: new THREE.Color(themeColorHex) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  useEffect(() => {
    screenUniforms.uThemePrimary.value.set(themeColorHex)
    if (screenMatRef.current?.uniforms?.uThemePrimary) {
      screenMatRef.current.uniforms.uThemePrimary.value.set(themeColorHex)
    }
  }, [themeColorHex, screenUniforms])

  const { panelWidth, panelHeight } = useMemo(
    () => computePanelDimensions(video.type, video.aspectRatio),
    [video.type, video.aspectRatio]
  )

  const { initialPosition, initialQuaternion, Rh } = useMemo(
    () => computePanelSphereAnchor(video, arcDegrees, sphereRadius, rowSeparation),
    [video, sphereRadius, arcDegrees, rowSeparation]
  )

  const wallRadius = sphereRadius + 0.3
  const { wallPosition, wallQuaternion, coverUvScale } = useMemo(
    () =>
      computeWallSlotTransform(
        wallSlot,
        wallRadius,
        initialPosition,
        initialQuaternion,
        panelWidth,
        panelHeight
      ),
    [wallSlot, wallRadius, initialPosition, initialQuaternion, panelWidth, panelHeight]
  )

  const panelGeos = useMemo(
    () => buildCurvedPanelGeometries(panelWidth, panelHeight, Rh, video.type, wallSlot, wallRadius),
    [panelWidth, panelHeight, Rh, video.type, wallSlot, wallRadius]
  )
  const { screenGeo, borderGeo, reticleGeo, playRingGeo, playTriangleGeo } = panelGeos

  usePanelTexture({
    thumbnailUrl: video.thumbnailUrl,
    imageUrl: video.imageUrl,
    maxAnisotropy,
    screenUniforms,
    screenMatRef,
  })

  // Explicit WebGL geometry disposal when panel geometries rebuild or unmount
  useEffect(() => {
    return () => {
      screenGeo.dispose()
      borderGeo.dispose()
      reticleGeo.dispose()
      playRingGeo?.dispose()
      playTriangleGeo?.dispose()
    }
  }, [screenGeo, borderGeo, reticleGeo, playRingGeo, playTriangleGeo])

  // Explicit WebGL material disposal & cursor reset on unmount only
  useEffect(() => {
    const backingMat = backingMatRef.current
    const screenMat = screenMatRef.current
    const borderMat = borderMatRef.current
    const reticleMat = reticleMatRef.current
    const playRingMat = playRingMatRef.current
    const playTriMat = playTriMatRef.current
    return () => {
      backingMat?.dispose()
      screenMat?.dispose()
      borderMat?.dispose()
      reticleMat?.dispose()
      playRingMat?.dispose()
      playTriMat?.dispose()
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'default'
      }
    }
  }, [])

  const displayTitle = usePanelTitleScramble({
    title: video.title,
    type: video.type,
    hqImageUrl: video.hqImageUrl,
    imageUrl: video.imageUrl,
    effectiveFocused,
    isDimmed,
  })

  const handlePointerEnter = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return
    e.stopPropagation()
    setIsHovered(true)
    onHoverChange?.(video.id, true)
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'pointer'
    }
  }

  const handlePointerLeave = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return
    e.stopPropagation()
    setIsHovered(false)
    onHoverChange?.(video.id, false)
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'default'
    }
  }

  const { mountPosition } = usePanelMotion({
    itemIndex: video.index,
    itemType: video.type,
    panelWidth,
    panelHeight,
    panelCurveRadius: Rh,
    sphereRadius,
    initialPosition,
    initialQuaternion,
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
    isWallMode,
    wallRow: wallSlot?.row ?? 0,
    wallCol: wallSlot?.col ?? 0,
    wallPosition,
    wallQuaternion,
    coverUvScale,
    themeColorHex,
    highlightColorHex,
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
  })

  return (
    <group
      ref={groupRef}
      position={mountPosition}
      quaternion={initialQuaternion}
      renderOrder={1}
      visible={scatterOnSelect ? true : !isDimmed || isSelected}
      data-testid={`curved-video-panel-${video.id}`}
    >
      {/* Solid opaque backing mesh to occlude background stars/geometry in depth buffer */}
      <mesh
        geometry={screenGeo}
        position={[0, 0, -0.003]}
        raycast={() => null}
      >
        <meshBasicMaterial
          ref={backingMatRef}
          color="#0c0b10"
          transparent
          opacity={1}
          depthWrite={true}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh
        ref={meshRef}
        geometry={screenGeo}
        data-testid={`curved-video-mesh-${video.id}`}
        onPointerDown={(e) => {
          e.stopPropagation()
        }}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(video)
        }}
        onPointerOver={handlePointerEnter}
        onPointerOut={handlePointerLeave}
      >
        <shaderMaterial
          ref={screenMatRef}
          uniforms={screenUniforms}
          vertexShader={SCREEN_VERTEX_SHADER}
          fragmentShader={SCREEN_FRAGMENT_SHADER}
          transparent
          depthWrite={true}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <lineLoop geometry={borderGeo} raycast={() => null}>
        <lineBasicMaterial
          ref={borderMatRef}
          color={themeColorHex}
          transparent
          opacity={isDimmed && !isSelected ? 0.0 : 0.40}
        />
      </lineLoop>

      <lineSegments
        geometry={reticleGeo}
        visible={focusReticles && !isDimmed}
        raycast={() => null}
        data-testid={`curved-panel-reticle-${video.id}`}
      >
        <lineBasicMaterial
          ref={reticleMatRef}
          color={highlightColorHex}
          transparent
          opacity={0}
        />
      </lineSegments>

      {video.type === 'video' && playRingGeo && playTriangleGeo && (
        <group position={[0, 0, 0.02]} raycast={() => null}>
          <lineLoop geometry={playRingGeo}>
            <lineBasicMaterial
              ref={playRingMatRef}
              color={effectiveFocused ? highlightColorHex : themeColorHex}
              transparent
              opacity={effectiveFocused ? 1.0 : 0.65}
            />
          </lineLoop>
          <lineLoop geometry={playTriangleGeo}>
            <lineBasicMaterial
              ref={playTriMatRef}
              color={effectiveFocused ? highlightColorHex : themeColorHex}
              transparent
              opacity={effectiveFocused ? 1.0 : 0.65}
            />
          </lineLoop>
        </group>
      )}

      <group ref={titleGroupRef} position={[0, -panelHeight / 2 - 0.10, 0]} raycast={() => null}>
        <Text
          ref={textRef}
          font="/fonts/Newsreader-Italic.ttf"
          fontStyle="italic"
          fontSize={0.082}
          {...({ curveRadius: Rh } as Record<string, unknown>)}
          maxWidth={panelWidth * 0.95}
          lineHeight={1.2}
          textAlign="center"
          color={effectiveFocused ? highlightColorHex : themeColorHex}
          anchorX="center"
          anchorY="top"
          letterSpacing={0.02}
          fillOpacity={effectiveFocused ? 1.0 : 0.75}
          raycast={() => null}
        >
          {displayTitle.toLowerCase()}
        </Text>
      </group>
    </group>
  )
}

export const CurvedVideoPanel = CurvedMediaPanel
