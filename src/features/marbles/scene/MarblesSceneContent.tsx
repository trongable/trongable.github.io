import React, { useCallback, useMemo, useRef } from 'react'
import { ThreeEvent, useThree } from '@react-three/fiber'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'
import { ParticleField } from '@/features/scene/ParticleField'
import { FloorCursorState, MeshFloor } from '@/features/marbles/scene/MeshFloor'
import { MarbleCascade } from '@/features/marbles/scene/MarbleCascade'
import type { MutablePovTelemetry as MarblePovTelemetry } from '@/features/marbles/math/marbleGlitchMath'
import { SkateparkArena } from '@/features/marbles/scene/SkateparkArena'
import { MARBLE_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
import { MarblesCameraRig } from '@/features/marbles/scene/MarblesCameraRig'
import type { MarblePovOrbitState } from '@/features/marbles/math/marblePovMath'
import { useSkateparkWarmup } from '@/features/marbles/hooks/useSkateparkWarmup'
import { computeResponsiveLaneHalfWidth } from '@/features/marbles/math/marblesViewportMath'

export interface MarblesSceneContentProps {
  theme: ThemeColor
  marbleSpecs?: MarbleSpec[]
  dropTrigger: number
  marblesParams: MarblesSceneParams
  isPaused: boolean
  isGlitching: boolean
  isArenaZoomed: boolean
  isSkateparkActive: boolean
  skateparkSeed: number
  focusedMarbleIndex: number | null
  isBulletTime: boolean
  orbitRef: React.RefObject<MarblePovOrbitState>
  wasOrbitDragRef: React.RefObject<boolean>
  onSelectPovMarble?: (idx: number) => void
  onPovMarbleInteract?: (nativeEvent?: Event) => void
  onTriggerMayhem?: () => void
  onSkyHorizonChange?: (percentFromTop: number) => void
}

/**
 * Inner R3F scene graph for `/marbles`: renders backdrop particles, interactive floor lensing,
 * batched skatepark arena, marble physics cascade, and responsive/POV camera rig.
 */
export const MarblesSceneContent: React.FC<MarblesSceneContentProps> = React.memo(({
  theme,
  marbleSpecs,
  dropTrigger,
  marblesParams,
  isPaused,
  isGlitching,
  isArenaZoomed,
  isSkateparkActive,
  skateparkSeed,
  focusedMarbleIndex,
  isBulletTime,
  orbitRef,
  wasOrbitDragRef,
  onSelectPovMarble,
  onPovMarbleInteract,
  onTriggerMayhem,
  onSkyHorizonChange,
}) => {
  const { size, gl, camera } = useThree()
  const cssWidth = size?.width || 1280
  const cssHeight = size?.height || 800
  const aspect = cssWidth / Math.max(1, cssHeight)

  const laneHalfWidth = computeResponsiveLaneHalfWidth(cssWidth, cssHeight)
  const floorCursorRef = useRef<FloorCursorState>({ x: 0, z: 0, active: false })
  const povTelemetryRef = useRef<MarblePovTelemetry>({
    index: null,
    x: 0,
    y: MARBLE_FLOOR_Y + 0.3,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 0.3,
  })

  useSkateparkWarmup(gl, camera, isSkateparkActive, theme)

  const skateparkLayout = useMemo(
    () => (isSkateparkActive ? generateSkateparkLayout(skateparkSeed) : null),
    [isSkateparkActive, skateparkSeed]
  )

  const handleFloorPointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    floorCursorRef.current.x = e.point.x
    floorCursorRef.current.z = e.point.z
    floorCursorRef.current.active = true
  }, [])

  const handleFloorPointerOut = useCallback(() => {
    floorCursorRef.current.active = false
  }, [])

  return (
    <>
      <ParticleField count={420} theme={theme} isPaused={isPaused} />
      <MeshFloor
        theme={theme}
        floorY={MARBLE_FLOOR_Y}
        floorCursorRef={floorCursorRef}
        params={marblesParams}
        skateparkActive={isSkateparkActive}
      />
      <mesh
        position={[0, MARBLE_FLOOR_Y, -3]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handleFloorPointerMove}
        onPointerOut={handleFloorPointerOut}
      >
        <planeGeometry args={[48, 42]} />
        <meshBasicMaterial transparent={true} opacity={0} depthWrite={false} />
      </mesh>
      {skateparkLayout && (
        <SkateparkArena
          layout={skateparkLayout}
          theme={theme}
          floorY={MARBLE_FLOOR_Y}
          isPaused={isPaused}
          isBulletTime={isBulletTime}
          floorCursorRef={floorCursorRef}
          params={marblesParams}
        />
      )}
      <MarbleCascade
        theme={theme}
        specs={marbleSpecs}
        dropTrigger={dropTrigger}
        isPaused={isPaused}
        isGlitching={isGlitching}
        floorY={MARBLE_FLOOR_Y}
        laneHalfWidth={laneHalfWidth}
        params={marblesParams}
        floorCursorRef={floorCursorRef}
        mayhemMode={isSkateparkActive}
        ramps={skateparkLayout?.ramps}
        acceleratorPads={skateparkLayout?.pads}
        focusedMarbleIndex={focusedMarbleIndex}
        isBulletTime={isBulletTime}
        povTelemetryRef={povTelemetryRef}
        wasOrbitDragRef={wasOrbitDragRef}
        onSelectPovMarble={onSelectPovMarble}
        onPovMarbleInteract={onPovMarbleInteract}
        onTriggerMayhem={onTriggerMayhem}
      />
      {/* Mounted after MarbleCascade so camera reads up-to-date marble pose in the same frame */}
      <MarblesCameraRig
        isArenaZoomed={isArenaZoomed}
        isSkateparkActive={isSkateparkActive}
        isPaused={isPaused}
        aspect={aspect}
        focusedMarbleIndex={focusedMarbleIndex}
        isBulletTime={isBulletTime}
        povTelemetryRef={povTelemetryRef}
        orbitRef={orbitRef}
        onSkyHorizonChange={onSkyHorizonChange}
      />
    </>
  )
})
