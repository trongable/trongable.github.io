import React, { useEffect, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { Tuner } from '@/features/tuner/Tuner'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import { AngelStudioCanvas } from '@/features/angel/scene/AngelStudioCanvas'
import { AngelCustomizerPanel } from '@/features/angel/components/AngelCustomizerPanel'
import { AngelHudSidebars } from '@/features/angel/components/AngelHudSidebars'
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

  // Scope page-specific Angel landscape theme & HUD surface tokens onto :root so shared HUD
  // components (SoundToggle, CyberTerminalLine, ReturnHomeButton, Tuner) stay cohesive, then
  // restore the global site theme on unmount.
  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const { hud } = state.activeAngelTheme
    root.style.setProperty('--theme-primary', state.activeAngelTheme.primary)
    root.style.setProperty('--theme-highlight', state.activeAngelTheme.highlight)
    root.style.setProperty('--theme-secondary', state.activeAngelTheme.secondary)
    root.style.setProperty('--theme-tertiary', state.activeAngelTheme.tertiary)
    root.style.setProperty('--angel-hud-bg', hud.bg)
    root.style.setProperty('--angel-hud-surface', hud.surface)
    root.style.setProperty('--angel-hud-border', hud.border)
    root.style.setProperty('--angel-hud-text', hud.text)
    root.style.setProperty('--angel-hud-hover-bg', hud.hoverBg)
    root.style.setProperty('--angel-hud-divider', hud.divider)
    root.style.setProperty('--angel-hud-active-ring', hud.activeRing)
    root.style.setProperty('--angel-accent-border', hud.accentBorder)
    root.style.setProperty('--angel-title-bg', hud.titleBg)
    root.style.setProperty('--angel-title-border', hud.titleBorder)
    root.style.setProperty('--angel-title-text', hud.titleText)
    return () => {
      root.style.setProperty('--theme-primary', currentTheme.primary)
      root.style.setProperty('--theme-highlight', currentTheme.highlight)
      root.style.removeProperty('--theme-secondary')
      root.style.removeProperty('--theme-tertiary')
      root.style.removeProperty('--angel-hud-bg')
      root.style.removeProperty('--angel-hud-surface')
      root.style.removeProperty('--angel-hud-border')
      root.style.removeProperty('--angel-hud-text')
      root.style.removeProperty('--angel-hud-hover-bg')
      root.style.removeProperty('--angel-hud-divider')
      root.style.removeProperty('--angel-hud-active-ring')
      root.style.removeProperty('--angel-accent-border')
      root.style.removeProperty('--angel-title-bg')
      root.style.removeProperty('--angel-title-border')
      root.style.removeProperty('--angel-title-text')
    }
  }, [
    state.activeAngelTheme,
    currentTheme.primary,
    currentTheme.highlight,
  ])

  useEffect(() => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.dataset.angelBackdrop = state.angelParams.backdropMode
    root.dataset.angelHud = state.angelParams.hudSurfaceMode
    return () => {
      delete root.dataset.angelBackdrop
      delete root.dataset.angelHud
    }
  }, [state.angelParams.backdropMode, state.angelParams.hudSurfaceMode])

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
      data-angel-hud={state.angelParams.hudSurfaceMode}
      style={{
        backgroundColor: state.activeAngelTheme.backgroundHex,
        backgroundImage: `linear-gradient(180deg, ${grad0} 0%, ${grad1} 52%, ${grad2} 100%)`,
      }}
      className="relative w-full h-dvh min-h-dvh overflow-hidden select-none overscroll-none transition-colors duration-300 motion-reduce:transition-none"
    >
      {/* Top-Left Navigation */}
      <ReturnHomeButton
        onClick={() => navigate('/?expanded=true')}
        className={
          isPastelBackdrop
            ? 'fixed top-5 left-5 z-40 inline-flex h-8 items-center rounded-full border border-[var(--angel-hud-border)] bg-[var(--angel-hud-bg)] px-3 backdrop-blur-md font-mono text-xs tracking-widest lowercase text-[var(--angel-hud-text)] hover:bg-[var(--angel-hud-hover-bg)] transition-colors cursor-pointer'
            : 'fixed top-6 left-6 z-40 inline-flex h-8 items-center rounded-full border border-[var(--angel-hud-border)] bg-[var(--angel-hud-bg)] px-3 backdrop-blur-md font-mono text-xs tracking-widest lowercase text-[var(--angel-hud-text)] hover:bg-[var(--angel-hud-hover-bg)] transition-colors cursor-pointer'
        }
      />

      {/* Screen Reader Accessible Heading */}
      <h1 className="sr-only">angel builder</h1>

      {/* 3D Viewport (full-bleed on both mobile and desktop so sheet motion never resizes WebGL) */}
      <div className="absolute inset-0 w-full h-full">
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

      {/* Left (View + Actions) & Right (Customize) Vertical Sidebars */}
      <AngelHudSidebars
        activeTab={state.activeTab}
        isSheetCollapsed={state.isSheetCollapsed}
        onSelectTab={state.handleSelectTab}
        focusPreset={state.focusPreset}
        onFocusChange={state.handleFocusChange}
        isTurntableActive={state.isTurntableActive}
        onToggleTurntable={state.handleToggleTurntable}
        onRandomize={state.handleRandomize}
        onReset={state.handleReset}
        onCopyLink={state.handleCopyLink}
        onSavePng={state.handleSavePng}
        copiedLink={state.copiedLink}
        isPastelBackdrop={isPastelBackdrop}
        isBlurred={isTunerVisible && isTunerDrawerOpen}
      />

      {/* Customizer HUD */}
      <AngelCustomizerPanel
        activeTab={state.activeTab}
        config={state.config}
        onChange={state.setConfig}
        onFocusChange={state.handleFocusChange}
        angelThemeId={state.angelThemeId}
        activeThemePrimaryHex={state.activeAngelTheme.primary}
        onAngelThemeChange={state.handleAngelThemeChange}
        onAngelCustomColorChange={state.handleAngelCustomColorChange}
        isCollapsed={state.isSheetCollapsed}
        onToggleCollapsed={state.handleToggleSheetCollapsed}
        onSetCollapsed={state.setIsSheetCollapsed}
        isPastelBackdrop={isPastelBackdrop}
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
