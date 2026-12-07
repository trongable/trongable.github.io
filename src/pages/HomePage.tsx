import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from '@/routes/Router'
import { SceneContainer } from '@/features/scene/SceneContainer'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { GeometryDispatcher } from '@/features/topologies/GeometryDispatcher'
import { Tuner } from '@/features/tuner/Tuner'
import {
  GeometryMode,
  AllGeometryParams,
  DEFAULT_GEOMETRY_PARAMS,
  DEFAULT_GEOMETRY_MODE,
  isValidGeometryMode,
} from '@/features/topologies/config/geometryConfig'
import { useAngelContainer } from '@/features/angel/AngelContainerContext'
import { useDebugDistance } from '@/context/DebugDistanceContext'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import { preloadUiSounds, useWrappedButtonSounds } from '@/utils/buttonSounds'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { useHomeCamera } from '@/pages/home/useHomeCamera'
import { useHomeInteraction } from '@/pages/home/useHomeInteraction'
import { useHomeQuerySync } from '@/pages/home/useHomeQuerySync'
import { useHomeConsoleCommands } from '@/pages/home/useHomeConsoleCommands'
import { HomeHudOverlay } from '@/pages/home/HomeHudOverlay'
import { HomeScreenReaderNav } from '@/pages/home/HomeScreenReaderNav'

export const HomePage: React.FC = () => {
  const { navigate, queryParams } = useRouter()
  const {
    currentTheme,
    initializeRandomHomeTheme,
    setTheme,
    setCustomColor,
    setIsThemeLocked,
    powerMode,
    setPowerMode,
    targetFps,
    targetDpr,
    isSleeping,
    isTunerVisible,
    setIsTunerVisible,
    isPauseParam,
    isAnimationPaused,
    setIsAnimationPaused,
    isGlitching,
    glitchDuration,
    setGlitchInterval,
    glitchImageRate,
    setGlitchImageRate,
    handleTriggerGlitchBurst,
    tunerShellProps,
  } = useScenePageShell({
    queryParams,
    standaloneTunerFallback: true,
  })
  const { containerStyle: angelContainer, setContainerStyle: setAngelContainer } =
    useAngelContainer()

  const {
    showDistance,
    setShowDistance,
    toggleDistance,
    distanceMetric,
    setDistanceMetric,
    toggleDistanceMetric,
    showCoordinates,
    setShowCoordinates,
    toggleCoordinates,
    coordFrame,
    setCoordFrame,
    toggleCoordFrame,
    cameraElevation,
    setCameraElevation,
    toggleCameraElevation,
  } = useDebugDistance()

  const activeGeoMode: GeometryMode = isValidGeometryMode(queryParams.geo)
    ? queryParams.geo
    : DEFAULT_GEOMETRY_MODE

  const isAnimationPausedRef = useRef(isAnimationPaused)
  isAnimationPausedRef.current = isAnimationPaused
  const { play: playBadgeClickSound } = useWrappedButtonSounds('hi75-medium')

  useEffect(() => {
    initializeRandomHomeTheme()
  }, [initializeRandomHomeTheme])

  const {
    cameraAngles,
    setCameraAngles,
    cameraAnglesRef,
    handleResetCameraAngles,
  } = useHomeCamera(cameraElevation, queryParams)

  const [geometryParams, setGeometryParams] = useState<AllGeometryParams>(DEFAULT_GEOMETRY_PARAMS)

  const handleModeChange = useCallback(
    (newMode: GeometryMode) => {
      const params = new URLSearchParams(window.location.search)
      if (newMode === DEFAULT_GEOMETRY_MODE) {
        params.delete('geo')
      } else {
        params.set('geo', newMode)
      }
      const queryString = params.toString()
      navigate(queryString ? `/?${queryString}` : '/')
    },
    [navigate]
  )

  const handleParamChange = <M extends GeometryMode, K extends keyof AllGeometryParams[M]>(
    mode: M,
    key: K,
    val: AllGeometryParams[M][K]
  ) => {
    setGeometryParams((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        [key]: val,
      },
    }))
  }

  const handleResetParams = (mode: GeometryMode) => {
    setGeometryParams((prev) => ({
      ...prev,
      [mode]: { ...DEFAULT_GEOMETRY_PARAMS[mode] },
    }))
  }

  const isHaloParam =
    queryParams.halo === 'true' ||
    queryParams.halo === '1' ||
    queryParams.expanded === 'true' ||
    queryParams.expanded === '1'

  const [isExpanded, setIsExpanded] = useState<boolean>(() => isHaloParam)
  const [isTouchHovered, setIsTouchHovered] = useState(false)
  const [welcomeDisplay, setWelcomeDisplay] = useState('welcome')
  const sceneContainerRef = useRef<HTMLDivElement | null>(null)

  const {
    spinDeltaRef,
    spinVelocityRef,
    isDraggingSpinRef,
    zoomScaleRef,
    suppressNextClickRef,
    handlePointerDown: handleScenePointerDown,
  } = useHomeInteraction({
    containerRef: sceneContainerRef,
    isExpanded,
    isPaused: isAnimationPaused,
  })

  useEffect(() => {
    preloadUiSounds()
  }, [])

  // Scramble glyphs while touch-hovered (press-and-hold tactile feedback on mobile)
  useEffect(() => {
    if (!isTouchHovered || isAnimationPaused) {
      setWelcomeDisplay('welcome')
      return
    }

    const interval = window.setInterval(() => {
      setWelcomeDisplay(scrambleGlyphs('welcome', Math.random() < 0.35 ? 2 : 1))
    }, 85)

    return () => window.clearInterval(interval)
  }, [isTouchHovered, isAnimationPaused])

  useHomeQuerySync({
    queryParams,
    isPauseParam,
    isHaloParam,
    setIsAnimationPaused,
    setIsExpanded,
    setIsTouchHovered,
    setWelcomeDisplay,
    setAngelContainer,
    setShowDistance,
    setCameraElevation,
  })

  useHomeConsoleCommands({
    setIsTunerVisible,
    setIsAnimationPaused,
    isAnimationPausedRef,
    handleModeChange,
    setAngelContainer,
    toggleDistance,
    setShowDistance,
    setDistanceMetric,
    toggleDistanceMetric,
    distanceMetric,
    toggleCoordinates,
    setShowCoordinates,
    setCoordFrame,
    toggleCoordFrame,
    coordFrame,
    setCameraElevation,
    toggleCameraElevation,
    cameraElevation,
    setCameraAngles,
    cameraAnglesRef,
    handleResetCameraAngles,
    handleTriggerGlitchBurst,
    setTheme,
    setCustomColor,
    setIsThemeLocked,
    setGlitchImageRate,
    setGlitchInterval,
    setPowerMode,
    powerMode,
    targetFps,
    targetDpr,
    isSleeping,
  })

  return (
    <main
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      className="relative w-full h-full min-h-dvh overflow-hidden bg-[#1c1b22] flex items-center justify-center select-none"
    >
      <GpuGlitchOverlay
        isActive={isGlitching}
        duration={glitchDuration}
        primaryColor={currentTheme.primary}
        imageProbability={glitchImageRate}
      />

      <SceneContainer
        containerRef={sceneContainerRef}
        isGlitching={isGlitching}
        isPaused={isAnimationPaused}
        cameraElevation={cameraElevation}
        cameraAngles={cameraAngles}
        theme={currentTheme}
        targetFps={targetFps}
        targetDpr={targetDpr}
        isSleeping={isSleeping}
        suppressNextClickRef={suppressNextClickRef}
        onPointerDown={handleScenePointerDown}
        onBackgroundClick={() => {
          if (isExpanded) {
            setIsExpanded(false)
            setIsTouchHovered(false)
            setWelcomeDisplay('welcome')
          }
        }}
      >
        <GeometryDispatcher
          mode={activeGeoMode}
          params={geometryParams}
          isExpanded={isExpanded}
          onSelect={(path) => {
            if (!suppressNextClickRef.current) {
              playBadgeClickSound()
              navigate(path)
            }
          }}
          isGlitching={isGlitching}
          isPaused={isAnimationPaused}
          theme={currentTheme}
          spinDeltaRef={spinDeltaRef}
          spinVelocityRef={spinVelocityRef}
          isDraggingSpinRef={isDraggingSpinRef}
          zoomScaleRef={zoomScaleRef}
        />
      </SceneContainer>

      <HomeScreenReaderNav
        onSelect={(path) => {
          playBadgeClickSound()
          navigate(path)
        }}
      />

      <HomeHudOverlay
        isExpanded={isExpanded}
        isTouchHovered={isTouchHovered}
        isGlitching={isGlitching}
        welcomeDisplay={welcomeDisplay}
        onExpand={() => setIsExpanded(true)}
        onToggleExpand={() => setIsExpanded((prev) => !prev)}
        onTouchStart={() => setIsTouchHovered(true)}
        onTouchEnd={() => {
          setIsTouchHovered(false)
          setWelcomeDisplay('welcome')
          setIsExpanded(true)
        }}
        onTouchCancel={() => {
          setIsTouchHovered(false)
          setWelcomeDisplay('welcome')
        }}
      />

      {isTunerVisible && (
        <Tuner
          activeMode={activeGeoMode}
          onModeChange={handleModeChange}
          params={geometryParams}
          onParamChange={handleParamChange}
          onResetParams={handleResetParams}
          angelContainer={angelContainer}
          onAngelContainerChange={setAngelContainer}
          showDistance={showDistance}
          onToggleShowDistance={setShowDistance}
          distanceMetric={distanceMetric}
          onDistanceMetricChange={setDistanceMetric}
          showCoordinates={showCoordinates}
          onToggleShowCoordinates={setShowCoordinates}
          coordFrame={coordFrame}
          onCoordFrameChange={setCoordFrame}
          cameraElevation={cameraElevation}
          onCameraElevationChange={setCameraElevation}
          cameraAngles={cameraAngles}
          onCameraAnglesChange={setCameraAngles}
          onResetCameraAngles={handleResetCameraAngles}
          {...tunerShellProps}
          onClose={() => {
            setIsTunerVisible(false)
            setIsAnimationPaused(false)
            try {
              window.localStorage.removeItem('trongngyn_tuner_visible')
              window.localStorage.removeItem('antigravity_tuner_visible')
            } catch {
              // ignore localStorage errors
            }
          }}
        />
      )}
    </main>
  )
}
