import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { CameraElevation } from '@/context/DebugDistanceContext'
import { ParticleField } from '@/features/scene/ParticleField'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { CameraController } from '@/features/scene/CameraController'
import {
  CameraAngles,
  ELEVATED_CAMERA_POS,
  EYE_LEVEL_CAMERA_POS,
} from '@/features/scene/cameraMath'

export interface SceneContainerProps {
  children: React.ReactNode
  containerRef?: React.RefObject<HTMLDivElement | null>
  isGlitching?: boolean
  theme?: ThemeColor
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  cameraElevation?: CameraElevation
  cameraAngles?: CameraAngles
  suppressNextClickRef?: React.MutableRefObject<boolean>
  onPointerDown?: (e: React.PointerEvent) => void
  onBackgroundClick?: () => void
}

const CANVAS_GL_CONFIG = {
  antialias: true,
  toneMapping: THREE.NoToneMapping,
}
const SCENE_BG_ARGS: [string] = ['#1c1b22']
const POINT_LIGHT_POS: [number, number, number] = [10, 10, 10]
const ELEVATED_CAMERA_CONFIG = { position: ELEVATED_CAMERA_POS, fov: 46 }
const EYE_LEVEL_CAMERA_CONFIG = { position: EYE_LEVEL_CAMERA_POS, fov: 46 }

export const SceneContainer: React.FC<SceneContainerProps> = ({
  children,
  containerRef,
  isGlitching,
  theme,
  targetFps = 60,
  targetDpr = [1, 2],
  isSleeping = false,
  isPaused = false,
  cameraElevation = 'elevated',
  cameraAngles,
  suppressNextClickRef,
  onPointerDown,
  onBackgroundClick,
}) => {
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)
  const cameraConfig =
    cameraElevation === 'eye-level' ? EYE_LEVEL_CAMERA_CONFIG : ELEVATED_CAMERA_CONFIG

  return (
    <div
      ref={containerRef}
      data-testid="scene-container"
      className={`absolute inset-0 pointer-events-auto touch-none transition-transform duration-75 ${
        isGlitching ? 'translate-x-[1.5px] -translate-y-[0.5px]' : ''
      }`}
      onPointerDown={onPointerDown}
      onClick={(e) => {
        if (suppressNextClickRef?.current) return
        if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === 'CANVAS') {
          onBackgroundClick?.()
        }
      }}
    >
      <Canvas
        camera={cameraConfig}
        dpr={targetDpr}
        frameloop={frameloopMode}
        onPointerMissed={(e) => {
          if (e.button === 0 && !suppressNextClickRef?.current) {
            onBackgroundClick?.()
          }
        }}
        gl={CANVAS_GL_CONFIG}
      >
        <FrameGovernor targetFps={targetFps} isSleeping={isSleeping} isPaused={isPaused} />
        <CameraController
          cameraElevation={cameraElevation}
          isPaused={isPaused}
          cameraAngles={cameraAngles}
        />
        <color attach="background" args={SCENE_BG_ARGS} />
        <ambientLight intensity={0.4} />
        <pointLight position={POINT_LIGHT_POS} intensity={0.8} />
        <ParticleField count={750} theme={theme} isPaused={isPaused} />
        <Suspense fallback={null}>
          {children}
        </Suspense>
      </Canvas>
    </div>
  )
}
