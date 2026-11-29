import React, { Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { AboutMarbleSpec } from '@/features/about/data/aboutData'
import { AboutSceneParams, DEFAULT_ABOUT_PARAMS } from '@/features/about/data/aboutTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { ParticleField } from '@/features/scene/ParticleField'
import { GravitationalBioText } from '@/features/about/scene/GravitationalBioText'
import { MeshFloor } from '@/features/about/scene/MeshFloor'
import { MarbleCascade } from '@/features/about/scene/MarbleCascade'
import { AboutGlitchField } from '@/features/about/scene/AboutGlitchField'
import { ABOUT_FLOOR_Y } from '@/features/about/math/marblePhysics'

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
  glitchDuration?: number
  glitchImageRate?: number
}

const AboutCameraRig: React.FC = () => {
  const { camera } = useThree()
  React.useEffect(() => {
    camera.lookAt(0, -0.32, -0.4)
  }, [camera])
  return null
}

const AboutSceneContent: React.FC<{
  theme: ThemeColor
  marbleSpecs?: AboutMarbleSpec[]
  dropTrigger: number
  aboutParams: AboutSceneParams
  isPaused: boolean
  isGlitching: boolean
  glitchDuration: number
  glitchImageRate: number
}> = ({
  theme,
  marbleSpecs,
  dropTrigger,
  aboutParams,
  isPaused,
  isGlitching,
  glitchDuration,
  glitchImageRate,
}) => {
  const { viewport } = useThree()
  const isCompact = viewport.width < 4.5
  const planeWidth = isCompact
    ? Math.min(viewport.width * 0.9, 3.1)
    : Math.min(viewport.width * 0.78, 5.4)
  const planeHeight = isCompact
    ? planeWidth * (1260 / 1152)
    : planeWidth * (1080 / 1600)
  const bioCenterY = isCompact ? 0.42 : 0.66
  const bioZ = -0.4
  const laneHalfWidth = isCompact ? Math.max(1.15, viewport.width * 0.45) : 2.7

  return (
    <>
      <AboutCameraRig />
      <ParticleField count={420} theme={theme} isPaused={isPaused} />
      <MeshFloor theme={theme} floorY={ABOUT_FLOOR_Y} />
      <AboutGlitchField
        isActive={isGlitching}
        isPaused={isPaused}
        duration={glitchDuration}
        primaryColor={theme.primary}
        imageProbability={glitchImageRate}
        bioZ={bioZ}
        floorY={ABOUT_FLOOR_Y}
      />
      <MarbleCascade
        theme={theme}
        specs={marbleSpecs}
        dropTrigger={dropTrigger}
        isPaused={isPaused}
        isGlitching={isGlitching}
        floorY={ABOUT_FLOOR_Y}
        laneHalfWidth={laneHalfWidth}
        params={aboutParams}
      />
      <GravitationalBioText
        theme={theme}
        isPaused={isPaused}
        positionY={bioCenterY}
        positionZ={bioZ}
        planeWidth={planeWidth}
        planeHeight={planeHeight}
        isCompact={isCompact}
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
  glitchDuration = 360,
  glitchImageRate = 1.0,
}) => {
  const frameloopMode = isSleeping
    ? 'never'
    : isPaused || targetFps !== null
      ? 'demand'
      : 'always'

  return (
    <div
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
            glitchDuration={glitchDuration}
            glitchImageRate={glitchImageRate}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
