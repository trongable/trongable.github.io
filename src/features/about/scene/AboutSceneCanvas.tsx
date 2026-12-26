import React, { Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { AboutBioParams, DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { ParticleField } from '@/features/scene/ParticleField'
import { GravitationalBioText } from '@/features/about/scene/GravitationalBioText'
import { resolveBioPlaneLayout } from '@/features/about/scene/bioBoundsMath'
import type { SkyExcludeRect } from '@/features/effects/glitchShapeGenerators'

export interface AboutSceneCanvasProps {
  theme: ThemeColor
  aboutParams?: AboutBioParams
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  onContentBoundsChange?: (bounds: SkyExcludeRect) => void
}

const AboutSceneContent: React.FC<{
  theme: ThemeColor
  aboutParams: AboutBioParams
  isPaused: boolean
  onContentBoundsChange?: (bounds: SkyExcludeRect) => void
}> = ({ theme, aboutParams, isPaused, onContentBoundsChange }) => {
  const { size } = useThree()
  const cssWidth = size?.width || 1280
  const cssHeight = size?.height || 800
  const { layoutMode, planeWidth, planeHeight } = resolveBioPlaneLayout(cssWidth, cssHeight)

  return (
    <>
      <ParticleField count={420} theme={theme} isPaused={isPaused} />
      <GravitationalBioText
        theme={theme}
        isPaused={isPaused}
        positionY={0}
        positionZ={-0.4}
        planeWidth={planeWidth}
        planeHeight={planeHeight}
        layoutMode={layoutMode}
        params={aboutParams}
        onContentBoundsChange={onContentBoundsChange}
      />
    </>
  )
}

export const AboutSceneCanvas: React.FC<AboutSceneCanvasProps> = ({
  theme,
  aboutParams = DEFAULT_ABOUT_BIO_PARAMS,
  targetFps = null,
  targetDpr = [1, 2],
  isSleeping = false,
  isPaused = false,
  onContentBoundsChange,
}) => {
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)

  return (
    <div
      data-testid="about-scene-container"
      className="relative w-full h-full overflow-hidden overscroll-none touch-none select-none bg-[#1c1b22]"
    >
      <Canvas
        camera={{ position: [0, 0, 6.2], fov: 46, near: 0.1, far: 60 }}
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
            aboutParams={aboutParams}
            isPaused={isPaused}
            onContentBoundsChange={onContentBoundsChange}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
