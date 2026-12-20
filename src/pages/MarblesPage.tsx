import React, { useEffect } from 'react'
import { useRouter } from '@/routes/Router'
import { useSound } from '@/context/SoundContext'
import { Tuner } from '@/features/tuner/Tuner'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { MarblesSceneCanvas } from '@/features/marbles/scene/MarblesSceneCanvas'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import { useMarblesPageState } from '@/pages/marbles/useMarblesPageState'
import { MarblesHudOverlay } from '@/pages/marbles/MarblesHudOverlay'

export const MarblesPage: React.FC = () => {
  const { navigate, queryParams } = useRouter()
  const {
    currentTheme,
    targetFps,
    targetDpr,
    isSleeping,
    isTunerVisible,
    isAnimationPaused,
    isGlitching,
    glitchDuration,
    glitchImageRate,
    tunerShellProps,
  } = useScenePageShell({ queryParams })

  const state = useMarblesPageState(queryParams)
  const { setIsToggleHidden } = useSound()
  const isMachinimaActive = state.isPovActive && state.isMachinimaMode

  useEffect(() => {
    setIsToggleHidden(isMachinimaActive)
    return () => setIsToggleHidden(false)
  }, [isMachinimaActive, setIsToggleHidden])

  return (
    <main
      data-testid="marbles-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      data-focused-marble={state.isPovActive ? state.focusedMarbleId : undefined}
      data-bullet-time={state.isPovActive && state.isBulletTime ? 'true' : undefined}
      data-machinima={state.isPovActive && state.isMachinimaMode ? 'true' : undefined}
      className="relative w-full h-dvh min-h-dvh bg-[#1c1b22] text-[var(--theme-primary)] overflow-hidden overscroll-none touch-none select-none"
    >
      <GpuGlitchOverlay
        isActive={isGlitching}
        duration={glitchDuration}
        primaryColor={currentTheme.primary}
        imageProbability={glitchImageRate}
        skyMaxYRef={state.skyHorizonRef}
        overlayRef={state.glitchOverlayRef}
      />

      {/* Top-Left Minimalist Navigation (hidden in Machinima mode) */}
      {!state.isMachinimaMode && (
        <ReturnHomeButton onClick={() => navigate('/?expanded=true')} />
      )}

      {/* Screen Reader Accessible Heading */}
      <h1 className="sr-only">marbles</h1>

      {/* 3D WebGL Scene: Mesh Floor, Ornament Marbles, Skatepark Arena */}
      <div className="absolute inset-0 w-full h-full">
        <MarblesSceneCanvas
          theme={currentTheme}
          marblesParams={state.marblesParams}
          marbleSpecs={state.marbleSpecs}
          dropTrigger={state.dropTrigger}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          isPaused={isAnimationPaused}
          isGlitching={isGlitching && !isAnimationPaused}
          isArenaZoomed={state.isArenaZoomed}
          isSkateparkActive={state.isSkateparkActive}
          skateparkSeed={state.skateparkSeed}
          focusedMarbleIndex={state.focusedMarbleIndex}
          isBulletTime={state.isBulletTime}
          isMachinimaMode={state.isMachinimaMode}
          onSelectPovMarble={state.handleSelectPovMarble}
          onCyclePovMarble={state.handleCyclePovMarble}
          onExitPov={state.handleEscapePov}
          onPinchExitPov={state.handleExitPov}
          onExitMachinima={state.handleExitMachinima}
          onPinchOut={state.handlePinchOut}
          onPinchIn={state.handlePinchIn}
          onTriggerMayhem={state.handleTriggerMayhem}
          onSkyHorizonChange={state.handleSkyHorizonChange}
        />
      </div>

      <MarblesHudOverlay
        isPovActive={state.isPovActive}
        isBulletTime={state.isBulletTime}
        isMachinimaMode={state.isMachinimaMode}
        onCyclePovMarble={state.handleCyclePovMarble}
        onEnterMachinima={() => state.setIsMachinimaMode(true)}
      />

      {/* Global Developer Tuner HUD (z-[60], hidden in Machinima mode) */}
      {isTunerVisible && !state.isMachinimaMode && (
        <Tuner
          isMarblesPage={true}
          marblesParams={state.marblesParams}
          onMarblesParamChange={state.handleMarblesParamChange}
          onResetMarblesParams={state.handleResetMarblesParams}
          onRedropMarbles={state.handleRedropMarbles}
          isSkateparkActive={state.isSkateparkActive}
          isArenaZoomed={state.isArenaZoomed}
          onToggleSkatepark={state.handleToggleSkatepark}
          onToggleArenaZoom={(zoomed) => state.setIsArenaZoomed(zoomed)}
          onRegenerateSkatepark={state.handleRegenerateSkatepark}
          {...tunerShellProps}
        />
      )}
    </main>
  )
}
