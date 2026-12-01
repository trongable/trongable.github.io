import React, { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { AboutMarbleSpec } from '@/features/about/data/aboutData'
import { AboutSceneParams, DEFAULT_ABOUT_PARAMS } from '@/features/about/data/aboutTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { ParticleField } from '@/features/scene/ParticleField'
import { GravitationalBioText } from '@/features/about/scene/GravitationalBioText'
import type { BioLayoutMode } from '@/features/about/shaders/bioTextShader'
import { FloorCursorState, MeshFloor } from '@/features/about/scene/MeshFloor'
import { MarbleCascade } from '@/features/about/scene/MarbleCascade'
import { SkateparkArena } from '@/features/about/scene/SkateparkArena'
import { ABOUT_FLOOR_Y } from '@/features/about/math/marblePhysics'
import { generateSkateparkLayout } from '@/features/about/math/marbleSkatepark'
import { useAboutPinchGesture } from '@/features/about/hooks/useAboutPinchGesture'

export interface AboutSceneCanvasProps {
  theme: ThemeColor
  marbleSpecs?: AboutMarbleSpec[]
  dropTrigger?: number
  aboutParams?: AboutSceneParams
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  isGlitching?: boolean
  glitchImageRate?: number
  isTextDismissed?: boolean
  isSkateparkActive?: boolean
  skateparkSeed?: number
  onPinchOut?: () => void
  onPinchIn?: () => void
}

const NORMAL_CAM_POS = new THREE.Vector3(0, 0.35, 6.2)
const NORMAL_LOOK_AT = new THREE.Vector3(0, -0.32, -0.4)
const ARENA_LOOK_AT = new THREE.Vector3(0, -1.65, -2.3)
const REF_VIEWPORT_HEIGHT = 2 * Math.tan((46 * Math.PI) / 360) * 6.2

const AboutCameraRig: React.FC<{
  isTextDismissed: boolean
  isPaused: boolean
  aspect: number
}> = ({ isTextDismissed, isPaused, aspect }) => {
  const { camera } = useThree()
  const lookAtRef = useRef(new THREE.Vector3(0, -0.32, -0.4))
  const targetPosRef = useRef(new THREE.Vector3(0, 0.35, 6.2))
  const dismissDelayRef = useRef(0)
  const prevDismissedRef = useRef(isTextDismissed)

  React.useEffect(() => {
    camera.lookAt(lookAtRef.current)
  }, [camera])

  useFrame((_, delta) => {
    if (isPaused) return
    const dt = Math.min(delta, 0.05)

    if (isTextDismissed !== prevDismissedRef.current) {
      dismissDelayRef.current = isTextDismissed ? 0.18 : 0
      prevDismissedRef.current = isTextDismissed
    }

    if (dismissDelayRef.current > 0) {
      dismissDelayRef.current = Math.max(0, dismissDelayRef.current - dt)
      return
    }

    if (isTextDismissed) {
      const portraitExtra = aspect < 1 ? (1 - aspect) * 6.8 : 0
      targetPosRef.current.set(0, 6.2 + portraitExtra * 0.55, 15.6 + portraitExtra)
    } else {
      targetPosRef.current.copy(NORMAL_CAM_POS)
    }

    const targetLook = isTextDismissed ? ARENA_LOOK_AT : NORMAL_LOOK_AT
    const dampSpeed = isTextDismissed ? 4.2 : 5.4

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

const AboutSceneContent: React.FC<{
  theme: ThemeColor
  marbleSpecs?: AboutMarbleSpec[]
  dropTrigger: number
  aboutParams: AboutSceneParams
  isPaused: boolean
  isGlitching: boolean
  glitchImageRate: number
  isTextDismissed: boolean
  isSkateparkActive: boolean
  skateparkSeed: number
  onTriggerMayhem?: () => void
}> = ({
  theme,
  marbleSpecs,
  dropTrigger,
  aboutParams,
  isPaused,
  isGlitching,
  glitchImageRate,
  isTextDismissed,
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
  const isMobileLandscape = cssHeight < 540 && cssWidth > cssHeight
  const layoutMode: BioLayoutMode = isMobilePortrait
    ? 'mobile-portrait'
    : isMobileLandscape
      ? 'mobile-landscape'
      : 'desktop'

  let planeWidth: number
  let planeHeight: number
  let bioCenterY: number
  if (layoutMode === 'mobile-portrait') {
    planeWidth = Math.min(refViewportWidth * 0.96, 3.2)
    planeHeight = planeWidth * (1420 / 1080)
    bioCenterY = 0.52
  } else if (layoutMode === 'mobile-landscape') {
    planeWidth = Math.min(refViewportWidth * 0.88, REF_VIEWPORT_HEIGHT * 1.65)
    planeHeight = planeWidth * (820 / 1860)
    bioCenterY = 0.62
  } else {
    planeWidth = Math.min(refViewportWidth * 0.8, 5.6)
    planeHeight = planeWidth * (1080 / 1600)
    bioCenterY = 0.66
  }

  const bioZ = -0.4
  const laneHalfWidth = isMobilePortrait ? Math.max(1.15, refViewportWidth * 0.45) : 2.7
  const floorCursorRef = useRef<FloorCursorState>({ x: 0, z: 0, active: false })

  const skateparkLayout = useMemo(
    () => (isSkateparkActive ? generateSkateparkLayout(skateparkSeed) : null),
    [isSkateparkActive, skateparkSeed]
  )

  return (
    <>
      <AboutCameraRig
        isTextDismissed={isTextDismissed}
        isPaused={isPaused}
        aspect={aspect}
      />
      <ParticleField count={420} theme={theme} isPaused={isPaused} />
      <MeshFloor
        theme={theme}
        floorY={ABOUT_FLOOR_Y}
        floorCursorRef={floorCursorRef}
        params={aboutParams}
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
        glitchImageRate={glitchImageRate}
        floorY={ABOUT_FLOOR_Y}
        laneHalfWidth={laneHalfWidth}
        params={aboutParams}
        floorCursorRef={floorCursorRef}
        mayhemMode={isSkateparkActive}
        ramps={skateparkLayout?.ramps}
        acceleratorPads={skateparkLayout?.pads}
        onTriggerMayhem={onTriggerMayhem}
      />
      <GravitationalBioText
        theme={theme}
        isPaused={isPaused}
        isDismissed={isTextDismissed}
        backdropActive={isSkateparkActive}
        positionY={bioCenterY}
        positionZ={bioZ}
        planeWidth={planeWidth}
        planeHeight={planeHeight}
        layoutMode={layoutMode}
        params={aboutParams}
      />
    </>
  )
}

export const AboutSceneCanvas: React.FC<AboutSceneCanvasProps> = ({
  theme,
  marbleSpecs,
  dropTrigger = 0,
  aboutParams = DEFAULT_ABOUT_PARAMS,
  targetFps = null,
  targetDpr = [1, 2],
  isSleeping = false,
  isPaused = false,
  isGlitching = false,
  glitchImageRate = 1.0,
  isTextDismissed = false,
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

  useAboutPinchGesture({
    containerRef,
    isPaused,
    onPinchOut: () => onPinchOut?.(),
    onPinchIn: () => onPinchIn?.(),
  })

  return (
    <div
      ref={containerRef}
      data-testid="about-scene-container"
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
          <AboutSceneContent
            theme={theme}
            marbleSpecs={marbleSpecs}
            dropTrigger={dropTrigger}
            aboutParams={aboutParams}
            isPaused={isPaused}
            isGlitching={isGlitching}
            glitchImageRate={glitchImageRate}
            isTextDismissed={isTextDismissed}
            isSkateparkActive={isSkateparkActive}
            skateparkSeed={skateparkSeed}
            onTriggerMayhem={onPinchOut}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
