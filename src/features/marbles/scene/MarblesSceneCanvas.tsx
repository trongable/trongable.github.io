import React, { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { ParticleField } from '@/features/scene/ParticleField'
import { FloorCursorState, MeshFloor } from '@/features/marbles/scene/MeshFloor'
import { MarbleCascade } from '@/features/marbles/scene/MarbleCascade'
import { SkateparkArena } from '@/features/marbles/scene/SkateparkArena'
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
}

const NORMAL_CAM_POS = new THREE.Vector3(0, 0.35, 6.2)
const NORMAL_LOOK_AT = new THREE.Vector3(0, -0.55, -0.4)
const ARENA_LOOK_AT = new THREE.Vector3(0, -1.65, -2.3)
const REF_VIEWPORT_HEIGHT = 2 * Math.tan((46 * Math.PI) / 360) * 6.2

const MarblesCameraRig: React.FC<{
  isArenaZoomed: boolean
  isPaused: boolean
  aspect: number
}> = ({ isArenaZoomed, isPaused, aspect }) => {
  const { camera } = useThree()
  const lookAtRef = useRef(new THREE.Vector3(0, -0.55, -0.4))
  const targetPosRef = useRef(new THREE.Vector3(0, 0.35, 6.2))
  const delayRef = useRef(0)
  const prevZoomedRef = useRef(isArenaZoomed)

  React.useEffect(() => {
    camera.lookAt(lookAtRef.current)
  }, [camera])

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

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPosRef.current.x, dampSpeed, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPosRef.current.y, dampSpeed, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPosRef.current.z, dampSpeed, dt)

    lookAtRef.current.x = THREE.MathUtils.damp(lookAtRef.current.x, targetLook.x, dampSpeed, dt)
    lookAtRef.current.y = THREE.MathUtils.damp(lookAtRef.current.y, targetLook.y, dampSpeed, dt)
    lookAtRef.current.z = THREE.MathUtils.damp(lookAtRef.current.z, targetLook.z, dampSpeed, dt)

    camera.lookAt(lookAtRef.current)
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
}> = ({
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
}) => {
  const { size } = useThree()
  const cssWidth = size?.width || 1280
  const cssHeight = size?.height || 800
  const aspect = cssWidth / Math.max(1, cssHeight)
  const refViewportWidth = REF_VIEWPORT_HEIGHT * aspect
  const isMobilePortrait = cssWidth < 640 && cssHeight >= cssWidth

  const laneHalfWidth = isMobilePortrait ? Math.max(1.15, refViewportWidth * 0.45) : 2.7
  const floorCursorRef = useRef<FloorCursorState>({ x: 0, z: 0, active: false })

  const skateparkLayout = useMemo(
    () => (isSkateparkActive ? generateSkateparkLayout(skateparkSeed) : null),
    [isSkateparkActive, skateparkSeed]
  )

  return (
    <>
      <MarblesCameraRig
        isArenaZoomed={isArenaZoomed}
        isPaused={isPaused}
        aspect={aspect}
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
        onPointerMove={(e) => {
          e.stopPropagation()
          floorCursorRef.current.x = e.point.x
          floorCursorRef.current.z = e.point.z
          floorCursorRef.current.active = true
        }}
        onPointerOut={() => {
          floorCursorRef.current.active = false
        }}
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
}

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
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const frameloopMode = isSleeping
    ? 'never'
    : isPaused || targetFps !== null
      ? 'demand'
      : 'always'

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
        camera={{ position: [0, 0.35, 6.2], fov: 46, near: 0.1, far: 60 }}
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
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
