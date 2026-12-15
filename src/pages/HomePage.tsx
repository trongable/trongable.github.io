import React, { useEffect, useRef } from 'react'
import { useRouter } from '@/routes/Router'
import { SceneContainer } from '@/features/scene/SceneContainer'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { GeometryDispatcher } from '@/features/topologies/GeometryDispatcher'
import { Tuner } from '@/features/tuner/Tuner'
import { clearTunerVisibilityStorage } from '@/features/tuner/tunerStorage'
import { useHomeTopologyParams } from '@/pages/home/useHomeTopologyParams'
import { useAngelContainer } from '@/features/angel/AngelContainerContext'
import { useDebugDistance } from '@/context/DebugDistanceContext'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { useHomeCamera } from '@/pages/home/useHomeCamera'
import { useHomeInteraction } from '@/pages/home/useHomeInteraction'
import { useHomeQuerySync } from '@/pages/home/useHomeQuerySync'
import { useHomeConsoleCommands } from '@/pages/home/useHomeConsoleCommands'
import { useHomeExpandState } from '@/pages/home/useHomeExpandState'
import { isHomeHaloParam } from '@/pages/home/homeQueryParams'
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

  const {
    activeGeoMode,
    geometryParams,
    handleModeChange,
    handleParamChange,
    handleResetParams,
  } = useHomeTopologyParams(queryParams, navigate)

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

  const isHaloParam = isHomeHaloParam(queryParams)
  const {
    isExpanded,
    setIsExpanded,
    isTouchHovered,
    setIsTouchHovered,
    welcomeDisplay,
    setWelcomeDisplay,
    handleCollapse,
  } = useHomeExpandState(isHaloParam, isAnimationPaused)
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
            handleCollapse()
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
            clearTunerVisibilityStorage()
          }}
        />
      )}
    </main>
  )
}
