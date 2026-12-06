import React, { Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { ParticleField } from '@/features/scene/ParticleField'
import { FloorCursorState, MeshFloor } from '@/features/marbles/scene/MeshFloor'
import { MarbleCascade } from '@/features/marbles/scene/MarbleCascade'
import { SkateparkArena } from '@/features/marbles/scene/SkateparkArena'
import { createPadMaterial } from '@/features/marbles/shaders/skateparkShaders'
import { ABOUT_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
import { useMarblesPinchGesture } from '@/features/marbles/hooks/useMarblesPinchGesture'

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
  onPinchOut?: () => void
  onPinchIn?: () => void
  onSkyHorizonChange?: (percentFromTop: number) => void
}

const NORMAL_CAM_POS = new THREE.Vector3(0, 0.35, 6.2)
const NORMAL_LOOK_AT = new THREE.Vector3(0, -0.55, -0.4)
const ARENA_LOOK_AT = new THREE.Vector3(0, -1.65, -2.3)
const REF_VIEWPORT_HEIGHT = 2 * Math.tan((46 * Math.PI) / 360) * 6.2
const MARBLES_CAMERA_CONFIG = {
  position: [0, 0.35, 6.2] as [number, number, number],
  fov: 46,
  near: 0.1,
  far: 60,
}
const MARBLES_GL_CONFIG = {
  antialias: true,
  powerPreference: 'high-performance' as const,
  toneMapping: THREE.NoToneMapping,
}
const SCENE_BG_COLOR: [string] = ['#1c1b22']

const MarblesCameraRig: React.FC<{
  isArenaZoomed: boolean
  isSkateparkActive: boolean
  isPaused: boolean
  aspect: number
  onSkyHorizonChange?: (percentFromTop: number) => void
}> = ({ isArenaZoomed, isSkateparkActive, isPaused, aspect, onSkyHorizonChange }) => {
  const { camera } = useThree()
  const lookAtRef = useRef(new THREE.Vector3(0, -0.55, -0.4))
  const targetPosRef = useRef(new THREE.Vector3(0, 0.35, 6.2))
  const horizonProbeRef = useRef(new THREE.Vector3())
  const lastHorizonPctRef = useRef<number>(-1)
  const delayRef = useRef(0)
  const prevZoomedRef = useRef(isArenaZoomed)

  const reportSkyHorizon = () => {
    if (!onSkyHorizonChange) return
    const skyCutoffZ = isSkateparkActive ? -18 : -12.5
    horizonProbeRef.current.set(0, ABOUT_FLOOR_Y, skyCutoffZ)
    horizonProbeRef.current.project(camera)
    const pct = THREE.MathUtils.clamp(
      Math.round((0.5 - horizonProbeRef.current.y * 0.5) * 1000) / 10,
      12,
      75
    )
    if (Math.abs(pct - lastHorizonPctRef.current) >= 0.5) {
      lastHorizonPctRef.current = pct
      onSkyHorizonChange(pct)
    }
  }

  React.useEffect(() => {
    camera.lookAt(lookAtRef.current)
    camera.updateMatrixWorld?.()
    reportSkyHorizon()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, aspect, isArenaZoomed, isSkateparkActive])

  useFrame((_, delta) => {
    if (isPaused) return
    const dt = Math.min(delta, 0.05)

    if (isArenaZoomed !== prevZoomedRef.current) {
      delayRef.current = isArenaZoomed ? 0.12 : 0
      prevZoomedRef.current = isArenaZoomed
    }

    if (delayRef.current > 0) {
      delayRef.current = Math.max(0, delayRef.current - dt)
      return
    }

    if (isArenaZoomed) {
      const portraitExtra = aspect < 1 ? (1 - aspect) * 6.8 : 0
      targetPosRef.current.set(0, 6.2 + portraitExtra * 0.55, 15.6 + portraitExtra)
    } else {
      targetPosRef.current.copy(NORMAL_CAM_POS)
    }

    const targetLook = isArenaZoomed ? ARENA_LOOK_AT : NORMAL_LOOK_AT
    const dampSpeed = isArenaZoomed ? 4.2 : 5.4

    const posDelta =
      Math.abs(camera.position.x - targetPosRef.current.x) +
      Math.abs(camera.position.y - targetPosRef.current.y) +
      Math.abs(camera.position.z - targetPosRef.current.z)
    const lookDelta =
      Math.abs(lookAtRef.current.x - targetLook.x) +
      Math.abs(lookAtRef.current.y - targetLook.y) +
      Math.abs(lookAtRef.current.z - targetLook.z)

    if (posDelta < 0.0002 && lookDelta < 0.0002) {
      return
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPosRef.current.x, dampSpeed, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPosRef.current.y, dampSpeed, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPosRef.current.z, dampSpeed, dt)

    lookAtRef.current.x = THREE.MathUtils.damp(lookAtRef.current.x, targetLook.x, dampSpeed, dt)
    lookAtRef.current.y = THREE.MathUtils.damp(lookAtRef.current.y, targetLook.y, dampSpeed, dt)
    lookAtRef.current.z = THREE.MathUtils.damp(lookAtRef.current.z, targetLook.z, dampSpeed, dt)

    camera.lookAt(lookAtRef.current)
    camera.updateMatrixWorld?.()
    reportSkyHorizon()
  })

  return null
}

const MarblesSceneContent: React.FC<{
  theme: ThemeColor
  marbleSpecs?: MarbleSpec[]
  dropTrigger: number
  marblesParams: MarblesSceneParams
  isPaused: boolean
  isGlitching: boolean
  isArenaZoomed: boolean
  isSkateparkActive: boolean
  skateparkSeed: number
  onTriggerMayhem?: () => void
  onSkyHorizonChange?: (percentFromTop: number) => void
}> = React.memo(({
  theme,
  marbleSpecs,
  dropTrigger,
  marblesParams,
  isPaused,
  isGlitching,
  isArenaZoomed,
  isSkateparkActive,
  skateparkSeed,
  onTriggerMayhem,
  onSkyHorizonChange,
}) => {
  const { size, gl, camera } = useThree()
  const cssWidth = size?.width || 1280
  const cssHeight = size?.height || 800
  const aspect = cssWidth / Math.max(1, cssHeight)
  const refViewportWidth = REF_VIEWPORT_HEIGHT * aspect
  const isMobilePortrait = cssWidth < 640 && cssHeight >= cssWidth

  const laneHalfWidth = isMobilePortrait ? Math.max(1.15, refViewportWidth * 0.45) : 2.7
  const floorCursorRef = useRef<FloorCursorState>({ x: 0, z: 0, active: false })
  const warmedPadShaderRef = useRef(false)

  // Pre-compile skatepark pad GLSL once when idle so zooming into Mayhem never stalls on shader compile
  useEffect(() => {
    if (warmedPadShaderRef.current || typeof window === 'undefined' || !gl?.compile) return
    warmedPadShaderRef.current = true
    const timer = window.setTimeout(() => {
      try {
        const tempGeo = new THREE.PlaneGeometry(1, 1, 1, 1)
        const tempMat = createPadMaterial(theme, 1.0)
        const tempMesh = new THREE.Mesh(tempGeo, tempMat)
        const tempScene = new THREE.Scene()
        tempScene.add(tempMesh)
        gl.compile(tempScene, camera)
        tempGeo.dispose()
        tempMat.dispose()
      } catch {
        // Ignore in headless/non-WebGL environments
      }
    }, 180)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera])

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
      <MarblesCameraRig
        isArenaZoomed={isArenaZoomed}
        isSkateparkActive={isSkateparkActive}
        isPaused={isPaused}
        aspect={aspect}
        onSkyHorizonChange={onSkyHorizonChange}
      />
      <ParticleField count={420} theme={theme} isPaused={isPaused} />
      <MeshFloor
        theme={theme}
        floorY={ABOUT_FLOOR_Y}
        floorCursorRef={floorCursorRef}
        params={marblesParams}
        skateparkActive={isSkateparkActive}
      />
      <mesh
        position={[0, ABOUT_FLOOR_Y, -4]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handleFloorPointerMove}
        onPointerOut={handleFloorPointerOut}
      >
        <planeGeometry args={[32, 28]} />
        <meshBasicMaterial transparent={true} opacity={0} depthWrite={false} />
      </mesh>
      {skateparkLayout && (
        <SkateparkArena
          layout={skateparkLayout}
          theme={theme}
          floorY={ABOUT_FLOOR_Y}
          isPaused={isPaused}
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
        floorY={ABOUT_FLOOR_Y}
        laneHalfWidth={laneHalfWidth}
        params={marblesParams}
        floorCursorRef={floorCursorRef}
        mayhemMode={isSkateparkActive}
        ramps={skateparkLayout?.ramps}
        acceleratorPads={skateparkLayout?.pads}
        onTriggerMayhem={onTriggerMayhem}
      />
    </>
  )
})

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
  onPinchOut,
  onPinchIn,
  onSkyHorizonChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)

  useMarblesPinchGesture({
    containerRef,
    isPaused,
    onPinchOut: () => onPinchOut?.(),
    onPinchIn: () => onPinchIn?.(),
  })

  return (
    <div
      ref={containerRef}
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
            onTriggerMayhem={onPinchOut}
            onSkyHorizonChange={onSkyHorizonChange}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
