import React, { useEffect, useState } from 'react'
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
  const [isTunerDrawerOpen, setIsTunerDrawerOpen] = useState(false)
  const isPastelBackdrop = state.angelParams.backdropMode === 'pastel'

  // Scope page-specific Angel landscape theme onto :root so shared HUD components
  // (SoundToggle, CyberTerminalLine, ReturnHomeButton, Tuner) stay cohesive, then
  // restore the global site theme on unmount.
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.style.setProperty('--theme-primary', state.activeAngelTheme.primary)
    root.style.setProperty('--theme-highlight', state.activeAngelTheme.highlight)
    root.style.setProperty('--theme-secondary', state.activeAngelTheme.secondary)
    root.style.setProperty('--theme-tertiary', state.activeAngelTheme.tertiary)
    return () => {
      root.style.setProperty('--theme-primary', currentTheme.primary)
      root.style.setProperty('--theme-highlight', currentTheme.highlight)
      root.style.removeProperty('--theme-secondary')
      root.style.removeProperty('--theme-tertiary')
    }
  }, [
    state.activeAngelTheme.primary,
    state.activeAngelTheme.highlight,
    state.activeAngelTheme.secondary,
    state.activeAngelTheme.tertiary,
    currentTheme.primary,
    currentTheme.highlight,
  ])

  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.dataset.angelBackdrop = state.angelParams.backdropMode
    return () => {
      delete root.dataset.angelBackdrop
    }
  }, [state.angelParams.backdropMode])

  useEffect(() => {
    if (!isTunerVisible) {
      setIsTunerDrawerOpen(false)
    }
  }, [isTunerVisible])

  const [grad0, grad1, grad2] = state.activeAngelTheme.backgroundGradient

  return (
    <main
      data-testid="angel-page"
      data-angel-theme={state.activeAngelTheme.id}
      data-angel-backdrop={state.angelParams.backdropMode}
      style={{
        backgroundColor: state.activeAngelTheme.backgroundHex,
        backgroundImage: `linear-gradient(180deg, ${grad0} 0%, ${grad1} 52%, ${grad2} 100%)`,
      }}
      className="relative flex flex-col md:block w-full h-dvh min-h-dvh overflow-hidden select-none overscroll-none transition-colors duration-300 motion-reduce:transition-none"
    >
      {/* Top-Left Navigation */}
      <ReturnHomeButton
        onClick={() => navigate('/?expanded=true')}
        className={
          isPastelBackdrop
            ? 'fixed top-5 left-5 z-40 rounded-full border border-[var(--theme-primary)]/35 bg-[#14131a]/85 px-3 py-1.5 backdrop-blur-md font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer'
            : 'fixed top-6 left-6 z-40 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer'
        }
      />

      {/* Screen Reader Accessible Heading */}
      <h1 className="sr-only">angel builder</h1>

      {/* 3D Viewport */}
      <div className="relative flex-1 min-h-0 w-full md:h-full md:pr-80">
        <AngelStudioCanvas
          config={state.config}
          primaryColorHex={state.activeAngelTheme.primary}
          highlightColorHex={state.activeAngelTheme.highlight}
          secondaryColorHex={state.activeAngelTheme.secondary}
          tertiaryColorHex={state.activeAngelTheme.tertiary}
          backgroundGradient={state.activeAngelTheme.backgroundGradient}
          backdropMode={state.angelParams.backdropMode}
          backgroundHex={state.activeAngelTheme.backgroundHex}
          rimColorHex={state.activeAngelTheme.rimLight}
          hemiSkyHex={state.activeAngelTheme.hemiSky}
          hemiGroundHex={state.activeAngelTheme.hemiGround}
          angelParams={state.angelParams}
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
        isTunerVisible={isTunerVisible}
        isBlurred={isTunerVisible && isTunerDrawerOpen}
      />

      {/* Global Tuner HUD (z-[60]) */}
      {isTunerVisible && (
        <Tuner
          {...tunerBaseProps}
          isAngelPage={true}
          angelContainer={state.config.containerStyle}
          onAngelContainerChange={(style) =>
            state.setConfig((prev) => ({ ...prev, containerStyle: style }))
          }
          angelParams={state.angelParams}
          onAngelParamChange={state.handleAngelParamChange}
          onResetAngelParams={state.handleResetAngelParams}
          angelThemeId={state.angelThemeId}
          onAngelThemeChange={state.handleAngelThemeChange}
          onAngelCustomColorChange={state.handleAngelCustomColorChange}
          currentThemePrimary={state.activeAngelTheme.primary}
          currentThemeHighlight={state.activeAngelTheme.highlight}
          onDrawerOpenChange={setIsTunerDrawerOpen}
        />
      )}
    </main>
  )
}
