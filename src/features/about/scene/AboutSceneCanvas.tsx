import React, { Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { AboutBioParams, DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { ParticleField } from '@/features/scene/ParticleField'
import { GravitationalBioText } from '@/features/about/scene/GravitationalBioText'
import type { BioLayoutMode } from '@/features/about/shaders/bioTextShader'
import type { SkyExcludeRect } from '@/features/effects/glitchGenerators'

export interface AboutSceneCanvasProps {
  theme: ThemeColor
  aboutParams?: AboutBioParams
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  onContentBoundsChange?: (bounds: SkyExcludeRect) => void
}

const REF_VIEWPORT_HEIGHT = 2 * Math.tan((46 * Math.PI) / 360) * 6.2

const AboutSceneContent: React.FC<{
  theme: ThemeColor
  aboutParams: AboutBioParams
  isPaused: boolean
  onContentBoundsChange?: (bounds: SkyExcludeRect) => void
}> = ({ theme, aboutParams, isPaused, onContentBoundsChange }) => {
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
  if (layoutMode === 'mobile-portrait') {
    planeWidth = Math.min(refViewportWidth * 0.96, 3.2)
    planeHeight = planeWidth * (1420 / 1080)
  } else if (layoutMode === 'mobile-landscape') {
    planeWidth = Math.min(refViewportWidth * 0.88, REF_VIEWPORT_HEIGHT * 1.65)
    planeHeight = planeWidth * (820 / 1860)
  } else {
    planeWidth = Math.min(refViewportWidth * 0.8, 5.6)
    planeHeight = planeWidth * (1080 / 1600)
  }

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
