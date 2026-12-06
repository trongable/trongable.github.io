import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from '@/routes/Router'
import { Tuner } from '@/features/tuner/Tuner'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { preloadUiSounds } from '@/utils/buttonSounds'
import { MarblesSceneCanvas } from '@/features/marbles/scene/MarblesSceneCanvas'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import {
  MARBLE_SPECS,
  MarbleSpec,
  randomizeMarbleSpecs,
} from '@/features/marbles/data/marblesData'
import {
  DEFAULT_MARBLES_PARAMS,
  MarblesSceneParams,
} from '@/features/marbles/data/marblesTunerConfig'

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

  const [marblesParams, setMarblesParams] = useState<MarblesSceneParams>(DEFAULT_MARBLES_PARAMS)
  const [marbleSpecs, setMarbleSpecs] = useState<MarbleSpec[]>(() => {
    if (queryParams?.random === 'false') {
      return MARBLE_SPECS
    }
    return randomizeMarbleSpecs(MARBLE_SPECS)
  })
  const [dropTrigger, setDropTrigger] = useState(0)
  const [isArenaZoomed, setIsArenaZoomed] = useState(false)
  const [isSkateparkActive, setIsSkateparkActive] = useState(false)
  const skyHorizonRef = useRef<number>(46)
  const glitchOverlayRef = useRef<HTMLDivElement | null>(null)

  const handleSkyHorizonChange = useCallback((pct: number) => {
    skyHorizonRef.current = pct
    if (glitchOverlayRef.current) {
      glitchOverlayRef.current.style.height = `${pct}%`
    }
  }, [])

  useEffect(() => {
    preloadUiSounds()
  }, [])
  const [skateparkSeed, setSkateparkSeed] = useState<number>(() =>
    Math.max(1, Math.floor(Math.random() * 100000))
  )

  const handleMarblesParamChange = useCallback(
    <K extends keyof MarblesSceneParams>(key: K, val: MarblesSceneParams[K]) => {
      setMarblesParams((prev) => ({ ...prev, [key]: val }))
    },
    []
  )

  const handleResetMarblesParams = useCallback(() => {
    setMarblesParams(DEFAULT_MARBLES_PARAMS)
    setIsArenaZoomed(false)
    setIsSkateparkActive(false)
  }, [])

  const handleRedropMarbles = useCallback(() => {
    setMarbleSpecs(randomizeMarbleSpecs(MARBLE_SPECS))
    setDropTrigger((prev) => prev + 1)
  }, [])

  const handlePinchOut = useCallback(() => {
    setIsArenaZoomed(true)
    setIsSkateparkActive(true)
  }, [])

  const handlePinchIn = useCallback(() => {
    setIsArenaZoomed(false)
  }, [])

  const handleRegenerateSkatepark = useCallback(() => {
    setIsSkateparkActive(true)
    setSkateparkSeed((prev) => (prev * 1103515245 + 12345) >>> 0 || 1337)
  }, [])

  return (
    <main
      data-testid="marbles-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      className="relative w-full h-dvh min-h-dvh bg-[#1c1b22] text-[var(--theme-primary)] overflow-hidden overscroll-none touch-none select-none"
    >
      <GpuGlitchOverlay
        isActive={isGlitching}
        duration={glitchDuration}
        primaryColor={currentTheme.primary}
        imageProbability={glitchImageRate}
        skyMaxYRef={skyHorizonRef}
        overlayRef={glitchOverlayRef}
      />

      {/* Top-Left Minimalist Navigation */}
      <button
        type="button"
        onClick={() => navigate('/?expanded=true')}
        className="fixed top-6 left-6 z-40 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
        aria-label="Return home"
      >
        ← home
      </button>

      {/* Screen Reader Accessible Heading */}
      <h1 className="sr-only">marbles</h1>

      {/* 3D WebGL Scene: Mesh Floor, Ornament Marbles, Skatepark Arena */}
      <div className="absolute inset-0 w-full h-full">
        <MarblesSceneCanvas
          theme={currentTheme}
          marbleSpecs={marbleSpecs}
          dropTrigger={dropTrigger}
          marblesParams={marblesParams}
          targetFps={targetFps}
          targetDpr={targetDpr}
          isSleeping={isSleeping}
          isPaused={isAnimationPaused}
          isGlitching={isGlitching && !isAnimationPaused}
          isArenaZoomed={isArenaZoomed}
          isSkateparkActive={isSkateparkActive}
          skateparkSeed={skateparkSeed}
          onPinchOut={handlePinchOut}
          onPinchIn={handlePinchIn}
          onSkyHorizonChange={handleSkyHorizonChange}
        />
      </div>

      {/* Global Developer Tuner HUD (z-[60]) */}
      {isTunerVisible && (
        <Tuner
          isMarblesPage={true}
          marblesParams={marblesParams}
          onMarblesParamChange={handleMarblesParamChange}
          onResetMarblesParams={handleResetMarblesParams}
          onRedropMarbles={handleRedropMarbles}
          isSkateparkActive={isSkateparkActive}
          isArenaZoomed={isArenaZoomed}
          onToggleSkatepark={(active) => setIsSkateparkActive(active)}
          onToggleArenaZoom={(zoomed) => setIsArenaZoomed(zoomed)}
          onRegenerateSkatepark={handleRegenerateSkatepark}
          {...tunerShellProps}
        />
      )}
    </main>
  )
}
