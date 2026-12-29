import React, { Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import type { AngelAvatarConfig } from '@/features/angel/data/angelCatalog'
import { AngelAvatarRig } from '@/features/angel/scene/AngelAvatarRig'
import type { CameraFocusPreset } from '@/features/angel/data/angelStudioMath'
import { StudioCameraRig } from '@/features/angel/scene/StudioCameraRig'
import { StudioLightRig } from '@/features/angel/scene/StudioLightRig'
import { StudioShadowStage } from '@/features/angel/scene/StudioShadowStage'
import {
  DEFAULT_ANGEL_SCENE_PARAMS,
  type AngelBackdropMode,
  type AngelSceneParams,
} from '@/features/angel/data/angelTunerConfig'

export type { CameraFocusPreset }

const DEFAULT_BACKGROUND_GRADIENT: readonly [string, string, string] = [
  '#131926',
  '#1b2436',
  '#2a2738',
]

interface AngelStudioCanvasProps {
  config: AngelAvatarConfig
  primaryColorHex: string
  highlightColorHex: string
  secondaryColorHex?: string
  tertiaryColorHex?: string
  backgroundGradient?: readonly [string, string, string]
  backdropMode?: AngelBackdropMode
  backgroundHex?: string
  rimColorHex?: string
  hemiSkyHex?: string
  hemiGroundHex?: string
  angelParams?: AngelSceneParams
  focusPreset: CameraFocusPreset
  focusSeq?: number
  isTurntableActive: boolean
  isPaused?: boolean
  isSleeping?: boolean
  targetFps?: number | null
  targetDpr?: number | [number, number]
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>
}

export const AngelStudioCanvas: React.FC<AngelStudioCanvasProps> = ({
  config,
  primaryColorHex,
  highlightColorHex,
  secondaryColorHex,
  tertiaryColorHex,
  backgroundGradient,
  backdropMode = 'pastel',
  backgroundHex = '#1c1b22',
  rimColorHex = '#d4adf0',
  hemiSkyHex = '#fff8f0',
  hemiGroundHex = '#2a2736',
  angelParams = DEFAULT_ANGEL_SCENE_PARAMS,
  focusPreset,
  focusSeq = 0,
  isTurntableActive,
  isPaused = false,
  isSleeping = false,
  targetFps = 60,
  targetDpr = [1, 2],
  canvasRef,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const isTransitioningRef = useRef(false)
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)
  const resolvedGradient = backgroundGradient ?? [backgroundHex, backgroundHex, backgroundHex]

  return (
    <div
      data-testid="angel-studio-canvas"
      className="relative w-full h-full touch-none select-none"
    >
      <Canvas
        shadows
        dpr={targetDpr}
        frameloop={frameloopMode}
        camera={{ position: [0.55, 0.25, 2.35], fov: 40, near: 0.05, far: 40 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          if (canvasRef) {
            canvasRef.current = gl.domElement
          }
        }}
      >
        <StudioShadowStage
          backgroundGradient={resolvedGradient ?? DEFAULT_BACKGROUND_GRADIENT}
          backdropMode={backdropMode}
        />
        <FrameGovernor targetFps={targetFps} isSleeping={isSleeping} isPaused={isPaused} />
        <StudioCameraRig
          focusPreset={focusPreset}
          focusSeq={focusSeq}
          controlsRef={controlsRef}
          isTransitioningRef={isTransitioningRef}
        />

        {/* Configurable 3-point toy studio lighting so shadows shift naturally */}
        <StudioLightRig
          controlsRef={controlsRef}
          lightAzimuthDeg={angelParams.lightAzimuthDeg}
          lightElevationDeg={angelParams.lightElevationDeg}
          lightFollowCamera={angelParams.lightFollowCamera}
          keyLightIntensity={angelParams.keyLightIntensity}
          rimLightIntensity={angelParams.rimLightIntensity}
          ambientIntensity={angelParams.ambientIntensity}
          rimColorHex={rimColorHex}
          hemiSkyHex={hemiSkyHex}
          hemiGroundHex={hemiGroundHex}
        />

        <Suspense fallback={null}>
          <AngelAvatarRig
            config={config}
            primaryColorHex={primaryColorHex}
            highlightColorHex={highlightColorHex}
            secondaryColorHex={secondaryColorHex}
            tertiaryColorHex={tertiaryColorHex}
            isTurntableActive={isTurntableActive}
            isPaused={isPaused}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping={true}
          dampingFactor={0.08}
          minDistance={0.9}
          maxDistance={4.8}
          minPolarAngle={Math.PI * 0.15}
          maxPolarAngle={Math.PI * 0.52}
          onStart={() => {
            isTransitioningRef.current = false
          }}
        />
      </Canvas>
    </div>
  )
}
