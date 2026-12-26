import React from 'react'
import { useRouter } from '@/routes/Router'
import { Tuner } from '@/features/tuner/Tuner'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import { AngelStudioCanvas } from '@/features/angel/scene/AngelStudioCanvas'
import { AngelCustomizerPanel } from '@/features/angel/components/AngelCustomizerPanel'
import { useAngelPageState } from '@/pages/angel/useAngelPageState'

export const AngelPage: React.FC = () => {
  const { navigate, queryParams } = useRouter()
  const {
    currentTheme,
    targetFps,
    targetDpr,
    isSleeping,
    isTunerVisible,
    isAnimationPaused: isPaused,
    tunerBaseProps,
  } = useScenePageShell({
    queryParams,
    enableGlitch: false,
    initialPaused: queryParams?.paused === 'true',
  })

  const state = useAngelPageState(queryParams)

  return (
    <main
      data-testid="angel-page"
      className="relative flex flex-col md:block w-full h-dvh min-h-dvh bg-[#1c1b22] overflow-hidden select-none overscroll-none"
    >
      {/* Top-Left Navigation & Title */}
      <div className="fixed top-6 left-6 z-40 flex items-center gap-4">
        <ReturnHomeButton
          onClick={() => navigate('/?expanded=true')}
          className="font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
        />
        <h1 className="font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)]/80">
          angel builder
        </h1>
      </div>

      {/* 3D Viewport */}
      <div className="relative flex-1 min-h-0 w-full md:h-full md:pr-80">
        <AngelStudioCanvas
          config={state.config}
          primaryColorHex={currentTheme.primary}
          highlightColorHex={currentTheme.highlight}
          focusPreset={state.focusPreset}
          focusSeq={state.focusSeq}
          isTurntableActive={state.isTurntableActive}
          isPaused={isPaused}
          isSleeping={isSleeping}
          targetFps={targetFps}
          targetDpr={targetDpr}
          canvasRef={state.canvasRef}
        />
      </div>

      {/* Customizer HUD */}
      <AngelCustomizerPanel
        config={state.config}
        onChange={state.setConfig}
        onReset={state.handleReset}
        onRandomize={state.handleRandomize}
        onCopyLink={state.handleCopyLink}
        onSavePng={state.handleSavePng}
        copiedLink={state.copiedLink}
        focusPreset={state.focusPreset}
        onFocusChange={state.handleFocusChange}
        isTurntableActive={state.isTurntableActive}
        onToggleTurntable={state.handleToggleTurntable}
      />

      {/* Global Tuner HUD (z-[60]) */}
      {isTunerVisible && <Tuner {...tunerBaseProps} />}
    </main>
  )
}
