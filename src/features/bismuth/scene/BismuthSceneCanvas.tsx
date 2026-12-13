import React, { Suspense, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { ParticleField } from '@/features/scene/ParticleField'
import type { BismuthParams, BismuthTelemetry } from '@/features/bismuth/data/bismuthConfig'
import type { HopperClusterStats } from '@/features/bismuth/math/bismuthCrystalMath'
import { BismuthCrystalMesh } from '@/features/bismuth/scene/BismuthCrystalMesh'

export interface BismuthSceneCanvasProps {
  theme: ThemeColor
  params: BismuthParams
  growthNonce: number
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  initialProgress?: number
  initialYaw?: number
  initialPitch?: number
  onStatsChange?: (stats: HopperClusterStats) => void
  onTelemetryChange?: (telemetry: BismuthTelemetry) => void
}

const CameraOrientationSync: React.FC<{
  yaw?: number
  pitch?: number
}> = ({ yaw, pitch }) => {
  const { camera, invalidate } = useThree()
  const appliedRef = useRef(false)

  React.useEffect(() => {
    if (!appliedRef.current && (typeof yaw === 'number' || typeof pitch === 'number')) {
      appliedRef.current = true
      const dist = 4.5
      const yRad = THREE.MathUtils.degToRad(yaw ?? 0)
      const pRad = THREE.MathUtils.degToRad(pitch ?? 14)
      camera.position.set(
        dist * Math.cos(pRad) * Math.sin(yRad),
        dist * Math.sin(pRad),
        dist * Math.cos(pRad) * Math.cos(yRad)
      )
      camera.lookAt(0, 0, 0)
      invalidate()
    }
  }, [yaw, pitch, camera, invalidate])

  return null
}

export const BismuthSceneCanvas: React.FC<BismuthSceneCanvasProps> = ({
  theme,
  params,
  growthNonce,
  targetFps = null,
  targetDpr = [1, 2],
  isSleeping = false,
  isPaused = false,
  initialProgress = 0,
  initialYaw,
  initialPitch,
  onStatsChange,
  onTelemetryChange,
}) => {
  const [isInteracting, setIsInteracting] = useState(false)
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)

  return (
    <div
      data-testid="bismuth-scene-container"
      className="relative w-full h-full overflow-hidden overscroll-none touch-none select-none bg-[#1c1b22]"
    >
      <Canvas
        camera={{ position: [0, 0.75, 4.45], fov: 44, near: 0.1, far: 60 }}
        dpr={targetDpr}
        frameloop={frameloopMode}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.NoToneMapping,
        }}
      >
        <color attach="background" args={['#1c1b22']} />
        <FrameGovernor targetFps={targetFps} isSleeping={isSleeping} isPaused={isPaused} />
        <CameraOrientationSync yaw={initialYaw} pitch={initialPitch} />

        <Suspense fallback={null}>
          <ParticleField count={280} theme={theme} isPaused={isPaused} />
          <BismuthCrystalMesh
            params={params}
            growthNonce={growthNonce}
            isPaused={isPaused}
            isInteracting={isInteracting}
            initialProgress={initialProgress}
            onStatsChange={onStatsChange}
            onTelemetryChange={onTelemetryChange}
          />
        </Suspense>

        <OrbitControls
          enablePan={false}
          enableDamping={true}
          dampingFactor={0.08}
          minDistance={2.2}
          maxDistance={8.5}
          onStart={() => setIsInteracting(true)}
          onEnd={() => setIsInteracting(false)}
        />
      </Canvas>
    </div>
  )
}
