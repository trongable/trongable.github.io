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
  computePanelSphericalAngles,
  computeSphericalPosition,
  computeWallSlots,
} from '@/features/gallery/data/galleryData'
import {
  GalleryChamberParams,
  DEFAULT_GALLERY_CHAMBER_PARAMS,
} from '@/features/gallery/data/galleryTunerConfig'
import { useTheme } from '@/context/ThemeContext'
import { triggerSelectionHaptic } from '@/utils/haptics'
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

  const handleSelect = onSelectItem ?? onSelectVideo ?? (() => {})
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
        params.sphereRadius,
        params.rowSeparation
      ),
    [items, params.wallGridMode, params.arcDegrees, params.sphereRadius, params.rowSeparation]
  )

  const panelDirections = useMemo<PanelDirectionEntry[]>(
    () =>
      items.map((item, idx) => {
        if (isWallMode && wallSlots.primarySlots[idx]) {
          const slot = wallSlots.primarySlots[idx]
          return {
            id: item.id,
            dir: computeSphericalPosition(1, slot.azimuthDeg, slot.elevationDeg),
          }
        }
        const { azimuthDeg, elevationDeg } = computePanelSphericalAngles(
          item,
          params.arcDegrees,
          params.sphereRadius,
          params.rowSeparation
        )
        return {
          id: item.id,
          dir: computeSphericalPosition(1, azimuthDeg, elevationDeg),
        }
      }),
    [items, isWallMode, wallSlots, params.arcDegrees, params.rowSeparation, params.sphereRadius]
  )

  const selectedTarget = useMemo(() => {
    if (!currentSelected) return null
    if (isWallMode) {
      const idx = items.findIndex((it) => it.id === currentSelected.id)
      const slot = idx >= 0 ? wallSlots.primarySlots[idx] : undefined
      if (slot) {
        return { id: currentSelected.id, azimuthDeg: slot.azimuthDeg, elevationDeg: slot.elevationDeg }
      }
    }
    const { azimuthDeg, elevationDeg } = computePanelSphericalAngles(
      currentSelected,
      params.arcDegrees,
      params.sphereRadius,
      params.rowSeparation
    )
    return { id: currentSelected.id, azimuthDeg, elevationDeg }
  }, [currentSelected, isWallMode, items, wallSlots, params.arcDegrees, params.rowSeparation, params.sphereRadius])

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

        {items.map((item, idx) => (
          <CurvedMediaPanel
            key={item.id}
            video={item}
            isDimmed={isDimmed}
            isSelected={currentSelected?.id === item.id}
            isOverlayActive={isOverlayActive}
            isPaused={isPaused}
            isFocused={!isDimmed && activeFocusId === item.id}
            onHoverChange={handleHoverChange}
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
            onSelect={handleSelect}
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
                onHoverChange={handleHoverChange}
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
                onSelect={handleSelect}
              />
            )
          })}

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
