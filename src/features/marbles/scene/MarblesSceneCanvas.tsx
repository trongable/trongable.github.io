import React, { Suspense, useCallback, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { MarblesSceneContent } from '@/features/marbles/scene/MarblesSceneContent'
import {
  MARBLES_CAMERA_FOV,
  MARBLES_NORMAL_CAM_COORDS,
  classifyMachinimaTapZone,
} from '@/features/marbles/scene/marblesViewportMath'
import { useMarblesPinchGesture } from '@/features/marbles/hooks/useMarblesPinchGesture'
import { useMarblePovOrbit } from '@/features/marbles/hooks/useMarblePovOrbit'

export interface MarblesSceneCanvasProps {
  theme: ThemeColor
  marbleSpecs?: MarbleSpec[]
  dropTrigger?: number
  marblesParams?: MarblesSceneParams
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  isGlitching?: boolean
  isArenaZoomed?: boolean
  isSkateparkActive?: boolean
  skateparkSeed?: number
  focusedMarbleIndex?: number | null
  isBulletTime?: boolean
  isMachinimaMode?: boolean
  onSelectPovMarble?: (idx: number) => void
  onCyclePovMarble?: (delta: -1 | 1) => void
  onExitPov?: () => void
  onPinchExitPov?: () => void
  onExitMachinima?: () => void
  onPinchOut?: () => void
  onPinchIn?: () => void
  onTriggerMayhem?: () => void
  onSkyHorizonChange?: (percentFromTop: number) => void
}

const MARBLES_CAMERA_CONFIG = {
  position: [...MARBLES_NORMAL_CAM_COORDS] as [number, number, number],
  fov: MARBLES_CAMERA_FOV,
  near: 0.1,
  far: 120,
}
const MARBLES_GL_CONFIG = {
  antialias: true,
  powerPreference: 'high-performance' as const,
  toneMapping: THREE.NoToneMapping,
}
const SCENE_BG_COLOR: [string] = ['#1c1b22']

export const MarblesSceneCanvas: React.FC<MarblesSceneCanvasProps> = ({
  theme,
  marbleSpecs,
  dropTrigger = 0,
  marblesParams = DEFAULT_MARBLES_PARAMS,
  targetFps = null,
  targetDpr = [1, 2],
  isSleeping = false,
  isPaused = false,
  isGlitching = false,
  isArenaZoomed = false,
  isSkateparkActive = false,
  skateparkSeed = 1337,
  focusedMarbleIndex = null,
  isBulletTime = false,
  isMachinimaMode = false,
  onSelectPovMarble,
  onCyclePovMarble,
  onExitPov,
  onPinchExitPov,
  onExitMachinima,
  onPinchOut,
  onPinchIn,
  onTriggerMayhem,
  onSkyHorizonChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const lastMarbleInteractEventRef = useRef<Event | null>(null)
  const lastCenterTapAtRef = useRef(-Infinity)
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)
  const isPovActive = isSkateparkActive && focusedMarbleIndex !== null

  const { orbitRef, wasOrbitDragRef } = useMarblePovOrbit({
    containerRef,
    isActive: isPovActive,
    isPaused,
    onExitPov,
    onPinchExitPov,
  })

  useMarblesPinchGesture({
    containerRef,
    isPaused,
    isDisabled: isPovActive,
    onPinchOut: () => onPinchOut?.(),
    onPinchIn: () => onPinchIn?.(),
  })

  const handlePovMarbleInteract = useCallback((nativeEvent?: Event) => {
    if (nativeEvent) {
      lastMarbleInteractEventRef.current = nativeEvent
    }
  }, [])

  const handleContainerClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isPovActive || !isMachinimaMode || isPaused) return
      if (wasOrbitDragRef.current) return
      if (e.nativeEvent && lastMarbleInteractEventRef.current === e.nativeEvent) return
      const targetEl = e.target as HTMLElement | null
      if (targetEl?.getAttribute?.('data-testid')?.startsWith('marbles-marble-')) return

      const el = containerRef.current
      if (!el) return
      const now = performance.now()
      const rect = el.getBoundingClientRect()
      const width = rect.width || (typeof window !== 'undefined' ? window.innerWidth : 0) || 1
      const relX = (e.clientX - rect.left) / width
      const zone = classifyMachinimaTapZone(relX)

      if (zone === 'prev') {
        onCyclePovMarble?.(-1)
      } else if (zone === 'next') {
        onCyclePovMarble?.(1)
      } else {
        if (now - lastCenterTapAtRef.current < 360) {
          lastCenterTapAtRef.current = -Infinity
          onExitMachinima?.()
        } else {
          lastCenterTapAtRef.current = now
        }
      }
    },
    [isPovActive, isMachinimaMode, isPaused, wasOrbitDragRef, onCyclePovMarble, onExitMachinima]
  )

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      data-testid="marbles-scene-container"
      className="relative w-full h-full overflow-hidden overscroll-none touch-none select-none bg-[#1c1b22]"
    >
      <Canvas
        camera={MARBLES_CAMERA_CONFIG}
        dpr={targetDpr}
        frameloop={frameloopMode}
        gl={MARBLES_GL_CONFIG}
      >
        <color attach="background" args={SCENE_BG_COLOR} />
        <FrameGovernor targetFps={targetFps} isSleeping={isSleeping} isPaused={isPaused} />
        <Suspense fallback={null}>
          <MarblesSceneContent
            theme={theme}
            marbleSpecs={marbleSpecs}
            dropTrigger={dropTrigger}
            marblesParams={marblesParams}
            isPaused={isPaused}
            isGlitching={isGlitching}
            isArenaZoomed={isArenaZoomed}
            isSkateparkActive={isSkateparkActive}
            skateparkSeed={skateparkSeed}
            focusedMarbleIndex={focusedMarbleIndex}
            isBulletTime={isBulletTime}
            orbitRef={orbitRef}
            wasOrbitDragRef={wasOrbitDragRef}
            onSelectPovMarble={onSelectPovMarble}
            onPovMarbleInteract={handlePovMarbleInteract}
            onTriggerMayhem={onTriggerMayhem ?? onPinchIn}
            onSkyHorizonChange={onSkyHorizonChange}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
