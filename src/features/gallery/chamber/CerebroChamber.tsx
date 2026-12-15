import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { CerebroSphereWall } from '@/features/gallery/chamber/CerebroSphereWall'
import { CerebroGlitchStorm } from '@/features/gallery/chamber/CerebroGlitchStorm'
import { CurvedMediaPanel } from '@/features/gallery/chamber/CurvedMediaPanel'
import {
  ChamberCameraController,
  PanelDirectionEntry,
} from '@/features/gallery/chamber/ChamberCameraController'
import { useChamberInput } from '@/features/gallery/chamber/useChamberInput'
import {
  CHAMBER_FOV_DEG,
  GalleryItem,
  GALLERY_DATA,
  WallSlotSpec,
  computePanelSphericalAngles,
  computeSphericalPosition,
  computeWallSlots,
} from '@/features/gallery/data/galleryData'
import {
  GalleryChamberParams,
  DEFAULT_GALLERY_CHAMBER_PARAMS,
} from '@/features/gallery/data/galleryTunerConfig'
import { useTheme } from '@/context/ThemeContext'
import { triggerSelectionHaptic } from '@/features/gallery/chamber/haptics'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'

export interface CerebroChamberProps {
  activeVideo?: GalleryItem | null
  selectedVideo?: GalleryItem | null
  activeItem?: GalleryItem | null
  selectedItem?: GalleryItem | null
  items?: GalleryItem[]
  params?: GalleryChamberParams
  dpr?: number | [number, number]
  isPaused?: boolean
  isGlitching?: boolean
  glitchDuration?: number
  glitchImageRate?: number
  onSelectVideo?: (item: GalleryItem) => void
  onSelectItem?: (item: GalleryItem) => void
}

const NOOP_SELECT = () => {}

function resolveItemSphericalAngles(
  item: GalleryItem,
  isWallMode: boolean,
  wallSlot: WallSlotSpec | undefined,
  params: GalleryChamberParams
): { azimuthDeg: number; elevationDeg: number } {
  if (isWallMode && wallSlot) {
    return { azimuthDeg: wallSlot.azimuthDeg, elevationDeg: wallSlot.elevationDeg }
  }
  return computePanelSphericalAngles(item, params.arcDegrees, params.rowSeparation)
}

interface ChamberPanelLayerProps {
  items: GalleryItem[]
  wallSlots: { primarySlots: WallSlotSpec[]; overflowSlots: WallSlotSpec[] }
  currentSelected: GalleryItem | null
  isDimmed: boolean
  isOverlayActive: boolean
  isPaused: boolean
  isWallMode: boolean
  activeFocusId: string | null
  params: GalleryChamberParams
  onHoverChange: (id: string, hovered: boolean) => void
  onSelect: (item: GalleryItem) => void
}

const ChamberPanelLayer: React.FC<ChamberPanelLayerProps> = ({
  items,
  wallSlots,
  currentSelected,
  isDimmed,
  isOverlayActive,
  isPaused,
  isWallMode,
  activeFocusId,
  params,
  onHoverChange,
  onSelect,
}) => (
  <>
    {items.map((item, idx) => (
      <CurvedMediaPanel
        key={item.id}
        video={item}
        isDimmed={isDimmed}
        isSelected={currentSelected?.id === item.id}
        isOverlayActive={isOverlayActive}
        isPaused={isPaused}
        isFocused={!isDimmed && activeFocusId === item.id}
        onHoverChange={onHoverChange}
        introCollapse={params.introCollapse}
        scatterOnSelect={params.scatterOnSelect}
        ambientFloat={params.ambientFloat}
        focusReticles={params.focusReticles}
        motionBlur={params.motionBlur}
        thumbnailScale={params.thumbnailScale}
        transitSpeed={params.transitSpeed}
        sphereRadius={params.sphereRadius}
        arcDegrees={params.arcDegrees}
        rowSeparation={params.rowSeparation}
        isWallMode={isWallMode}
        wallSlot={wallSlots.primarySlots[idx]}
        onSelect={onSelect}
      />
    ))}

    {params.wallGridMode === '6x12' &&
      isWallMode &&
      wallSlots.overflowSlots.map((slot) => {
        const donorItem = items[slot.itemIndex]
        if (!donorItem) return null
        return (
          <CurvedMediaPanel
            key={`wall-fill-${slot.row}-${slot.col}`}
            video={donorItem}
            isDimmed={isDimmed}
            isSelected={false}
            isOverlayActive={isOverlayActive}
            isPaused={isPaused}
            isFocused={false}
            onHoverChange={onHoverChange}
            introCollapse={false}
            scatterOnSelect={params.scatterOnSelect}
            ambientFloat={false}
            focusReticles={false}
            motionBlur={params.motionBlur}
            thumbnailScale={params.thumbnailScale}
            transitSpeed={params.transitSpeed}
            sphereRadius={params.sphereRadius}
            arcDegrees={params.arcDegrees}
            rowSeparation={params.rowSeparation}
            isWallMode={true}
            wallSlot={slot}
            onSelect={onSelect}
          />
        )
      })}
  </>
)

export const CerebroChamber: React.FC<CerebroChamberProps> = ({
  activeVideo,
  selectedVideo,
  activeItem,
  selectedItem,
  items = GALLERY_DATA,
  params = DEFAULT_GALLERY_CHAMBER_PARAMS,
  dpr = [1, 2],
  isPaused = false,
  isGlitching = false,
  glitchDuration = 360,
  glitchImageRate = 1.0,
  onSelectVideo,
  onSelectItem,
}) => {
  const { currentTheme } = useTheme()
  const effectiveActive = activeItem ?? activeVideo ?? null
  const effectiveSelected = selectedItem ?? selectedVideo ?? null
  const currentSelected = effectiveSelected ?? effectiveActive
  const isDimmed = Boolean(currentSelected)
  const isOverlayActive = Boolean(effectiveActive)

  const handleSelect = onSelectItem ?? onSelectVideo ?? NOOP_SELECT
  const containerRef = useRef<HTMLDivElement>(null)
  const [isWallMode, setIsWallMode] = useState(false)

  const handlePinchZoomMode = useCallback((enterWallMode: boolean) => {
    setIsWallMode(enterWallMode)
  }, [])

  const [centeredId, setCenteredId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const activeFocusId = hoveredId ?? (params.centerZoom ? centeredId : null)
  const effectiveReticleId = !isDimmed && params.focusReticles ? activeFocusId : null
  const hasSettledInitialReticleRef = useRef(false)
  const prevReticleIdRef = useRef<string | null>(null)
  const { play: playKnobSound } = useWrappedButtonSounds('hi75-knob', { volume: 0.25 })

  useEffect(() => {
    if (isDimmed) return
    if (!hasSettledInitialReticleRef.current && hoveredId === null) {
      if (effectiveReticleId !== null) {
        hasSettledInitialReticleRef.current = true
        prevReticleIdRef.current = effectiveReticleId
      }
      return
    }
    hasSettledInitialReticleRef.current = true
    if (effectiveReticleId && effectiveReticleId !== prevReticleIdRef.current) {
      if (triggerSelectionHaptic()) {
        playKnobSound()
      }
    }
    prevReticleIdRef.current = effectiveReticleId
  }, [effectiveReticleId, isDimmed, hoveredId, playKnobSound])

  const clearHover = useCallback(() => setHoveredId(null), [])
  const handleHoverChange = useCallback((id: string, hovered: boolean) => {
    setHoveredId((prev) => (hovered ? id : prev === id ? null : prev))
  }, [])

  const {
    isDraggingRef,
    dragDeltaRef,
    releaseVelocityRef,
    wheelDeltaRef,
    activeKeysRef,
    handlePointerDown,
  } = useChamberInput({
    containerRef,
    isDimmed,
    params,
    onClearHover: clearHover,
    onPinchZoomMode: handlePinchZoomMode,
  })

  const wallSlots = useMemo(
    () =>
      computeWallSlots(
        items,
        params.wallGridMode,
        params.arcDegrees,
        params.rowSeparation
      ),
    [items, params.wallGridMode, params.arcDegrees, params.rowSeparation]
  )

  const panelDirections = useMemo<PanelDirectionEntry[]>(
    () =>
      items.map((item, idx) => {
        const { azimuthDeg, elevationDeg } = resolveItemSphericalAngles(
          item,
          isWallMode,
          wallSlots.primarySlots[idx],
          params
        )
        return {
          id: item.id,
          dir: computeSphericalPosition(1, azimuthDeg, elevationDeg),
        }
      }),
    [items, isWallMode, wallSlots, params]
  )

  const selectedTarget = useMemo(() => {
    if (!currentSelected) return null
    const idx = isWallMode ? items.findIndex((it) => it.id === currentSelected.id) : -1
    const wallSlot = idx >= 0 ? wallSlots.primarySlots[idx] : undefined
    const { azimuthDeg, elevationDeg } = resolveItemSphericalAngles(
      currentSelected,
      isWallMode,
      wallSlot,
      params
    )
    return { id: currentSelected.id, azimuthDeg, elevationDeg }
  }, [currentSelected, isWallMode, items, wallSlots, params])

  // Page visibility 0% GPU sleep management
  const [isTabVisible, setIsTabVisible] = useState(true)

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState !== 'hidden')
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(() => {
    if (isDimmed) {
      setHoveredId(null)
    }
  }, [isDimmed])

  return (
    <div
      ref={containerRef}
      data-testid="cerebro-chamber-container"
      className="relative w-full h-full min-h-dvh flex items-center justify-center overflow-hidden overscroll-none touch-none select-none bg-[#0c0b10]"
      onPointerDown={handlePointerDown}
    >
      <Canvas
        camera={{ position: [0, 0, 0], fov: CHAMBER_FOV_DEG }}
        dpr={dpr}
        frameloop={isTabVisible ? 'always' : 'never'}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <color attach="background" args={['#0c0b10']} />

        <ChamberCameraController
          isDimmed={isDimmed}
          isPaused={isPaused}
          isDraggingRef={isDraggingRef}
          dragDeltaRef={dragDeltaRef}
          releaseVelocityRef={releaseVelocityRef}
          wheelDeltaRef={wheelDeltaRef}
          activeKeysRef={activeKeysRef}
          panelDirections={panelDirections}
          selectedTarget={selectedTarget}
          onCenteredItemChange={setCenteredId}
          params={params}
        />

        <CerebroSphereWall
          radius={params.sphereRadius + 0.3}
          wallGridMode={params.wallGridMode}
          isDimmed={isDimmed}
          isPaused={isPaused}
          particleCount={params.particleCount}
        />

        <ChamberPanelLayer
          items={items}
          wallSlots={wallSlots}
          currentSelected={currentSelected}
          isDimmed={isDimmed}
          isOverlayActive={isOverlayActive}
          isPaused={isPaused}
          isWallMode={isWallMode}
          activeFocusId={activeFocusId}
          params={params}
          onHoverChange={handleHoverChange}
          onSelect={handleSelect}
        />

        <CerebroGlitchStorm
          isActive={isGlitching && !isDimmed}
          isPaused={isPaused}
          isWallMode={isWallMode}
          duration={glitchDuration}
          primaryColor={currentTheme.primary}
          imageProbability={glitchImageRate}
          sphereRadius={params.sphereRadius}
        />
      </Canvas>
      <div
        data-testid="cerebro-vignette-overlay"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          params.vignette && !isDimmed ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 70% 68% at 50% 50%, rgba(12, 11, 16, 0) 42%, rgba(12, 11, 16, 0.55) 74%, rgba(12, 11, 16, 0.94) 100%)',
        }}
      />
    </div>
  )
}
