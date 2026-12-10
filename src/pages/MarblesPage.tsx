import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRouter } from '@/routes/Router'
import { Tuner } from '@/features/tuner/Tuner'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { preloadUiSounds, useWrappedButtonSounds } from '@/utils/buttonSounds'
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
  resolveInitialMarbleTextureQuality,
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

  const initialTextureQuality = resolveInitialMarbleTextureQuality(queryParams)
  const [marblesParams, setMarblesParams] = useState<MarblesSceneParams>(() => ({
    ...DEFAULT_MARBLES_PARAMS,
    marbleTextureQuality: resolveInitialMarbleTextureQuality(queryParams),
  }))
  const [marbleSpecs, setMarbleSpecs] = useState<MarbleSpec[]>(() => {
    if (queryParams?.random === 'false') {
      return MARBLE_SPECS
    }
    return randomizeMarbleSpecs(MARBLE_SPECS)
  })
  const [dropTrigger, setDropTrigger] = useState(0)
  const [isArenaZoomed, setIsArenaZoomed] = useState(false)
  const [isSkateparkActive, setIsSkateparkActive] = useState(false)
  const [focusedMarbleIndex, setFocusedMarbleIndex] = useState<number | null>(null)
  const [isBulletTime, setIsBulletTime] = useState(false)
  const [isMachinimaMode, setIsMachinimaMode] = useState(false)
  const focusedMarbleIndexRef = useRef<number | null>(null)
  const isMachinimaModeRef = useRef(false)
  focusedMarbleIndexRef.current = focusedMarbleIndex
  isMachinimaModeRef.current = isMachinimaMode
  const sortedPovIndices = useMemo(
    () =>
      marbleSpecs
        .map((spec, idx) => ({ id: spec.id, idx }))
        .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
        .map((entry) => entry.idx),
    [marbleSpecs]
  )
  const skyHorizonRef = useRef<number>(46)
  const glitchOverlayRef = useRef<HTMLDivElement | null>(null)
  const { play: playMarbleCycleSound } = useWrappedButtonSounds('tonal-on')

  const handleSkyHorizonChange = useCallback((pct: number) => {
    skyHorizonRef.current = pct
    if (glitchOverlayRef.current) {
      glitchOverlayRef.current.style.height = `${pct}%`
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => preloadUiSounds(), { timeout: 1000 })
      return () => win.cancelIdleCallback?.(idleId)
    }
    const timerId = window.setTimeout(() => preloadUiSounds(), 600)
    return () => window.clearTimeout(timerId)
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
    setMarblesParams({
      ...DEFAULT_MARBLES_PARAMS,
      marbleTextureQuality: initialTextureQuality,
    })
    setIsArenaZoomed(false)
    setIsSkateparkActive(false)
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
    setIsMachinimaMode(false)
  }, [])

  const handleRedropMarbles = useCallback(() => {
    setMarbleSpecs(randomizeMarbleSpecs(MARBLE_SPECS))
    setDropTrigger((prev) => prev + 1)
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
    setIsMachinimaMode(false)
  }, [])

  const handleSelectPovMarble = useCallback((idx: number) => {
    if (focusedMarbleIndexRef.current === idx) {
      setIsBulletTime((prevBullet) => !prevBullet)
      return
    }
    focusedMarbleIndexRef.current = idx
    setFocusedMarbleIndex(idx)
  }, [])

  const handleExitPov = useCallback(() => {
    setIsMachinimaMode(false)
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
  }, [])

  const handleEscapePov = useCallback(() => {
    if (isMachinimaModeRef.current) {
      setIsMachinimaMode(false)
      return
    }
    handleExitPov()
  }, [handleExitPov])

  const handleExitMachinima = useCallback(() => {
    setIsMachinimaMode(false)
  }, [])

  const handleCyclePovMarble = useCallback(
    (delta: -1 | 1) => {
      const count = sortedPovIndices.length
      if (count === 0) return
      const curIdx = focusedMarbleIndexRef.current
      const orderPos = curIdx === null ? 0 : sortedPovIndices.indexOf(curIdx)
      const safePos = orderPos >= 0 ? orderPos : 0
      const next = sortedPovIndices[(safePos + delta + count) % count]
      focusedMarbleIndexRef.current = next
      setFocusedMarbleIndex(next)
      playMarbleCycleSound()
    },
    [sortedPovIndices, playMarbleCycleSound]
  )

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

  const isPovActive = isSkateparkActive && focusedMarbleIndex !== null
  const focusedMarbleId =
    focusedMarbleIndex !== null ? marbleSpecs[focusedMarbleIndex]?.id : undefined

  return (
    <main
      data-testid="marbles-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      data-focused-marble={isPovActive ? focusedMarbleId : undefined}
      data-bullet-time={isPovActive && isBulletTime ? 'true' : undefined}
      data-machinima={isPovActive && isMachinimaMode ? 'true' : undefined}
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

      {/* Top-Left Minimalist Navigation (hidden in Machinima mode) */}
      {!isMachinimaMode && (
        <button
          type="button"
          onClick={() => navigate('/?expanded=true')}
          className="fixed top-6 left-6 z-40 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
          aria-label="Return home"
        >
          ← home
        </button>
      )}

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
          focusedMarbleIndex={focusedMarbleIndex}
          isBulletTime={isBulletTime}
          isMachinimaMode={isMachinimaMode}
          onSelectPovMarble={handleSelectPovMarble}
          onCyclePovMarble={handleCyclePovMarble}
          onExitPov={handleEscapePov}
          onExitMachinima={handleExitMachinima}
          onPinchOut={handlePinchOut}
          onPinchIn={handlePinchIn}
          onSkyHorizonChange={handleSkyHorizonChange}
        />
      </div>

      {/* Independent Top-Center Bullet Time Announcement + Subtle Vignette (prevents bottom HUD mobile wrap) */}
      {isPovActive && isBulletTime && !isMachinimaMode && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-30 border border-[var(--theme-highlight)]/25 shadow-[inset_0_0_72px_rgba(0,0,0,0.45)]"
          />
          <div
            data-testid="marbles-bullet-time-badge"
            className="pointer-events-none fixed top-6 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded border border-[var(--theme-highlight)]/65 bg-[#14131a]/85 text-[var(--theme-highlight)] font-mono text-[11px] sm:text-xs tracking-widest lowercase backdrop-blur-md whitespace-nowrap"
          >
            bullet time
          </div>
        </>
      )}

      {/* Minimalist 3rd-Person POV HUD (single-line layout on mobile & desktop, hidden in Machinima mode) */}
      {isPovActive && !isMachinimaMode && (
        <div
          data-testid="marbles-pov-hud"
          className="fixed bottom-5 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto z-40 flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2.5 font-mono text-[11px] sm:text-xs tracking-wider sm:tracking-widest lowercase text-[var(--theme-primary)] whitespace-nowrap"
        >
          <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 backdrop-blur-md">
            <button
              type="button"
              onClick={() => handleCyclePovMarble(-1)}
              aria-label="Previous marble POV"
              className="p-0.5 rounded hover:bg-[var(--theme-primary)]/15 hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="px-1">pov · {focusedMarbleId ?? 'marble'}</span>
            <button
              type="button"
              onClick={() => handleCyclePovMarble(1)}
              aria-label="Next marble POV"
              className="p-0.5 rounded hover:bg-[var(--theme-primary)]/15 hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setIsMachinimaMode(true)}
              aria-label="Enter machinima mode"
              className="px-2 sm:px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md"
            >
              machinima
            </button>
            <button
              type="button"
              onClick={handleExitPov}
              aria-label="Exit 3rd person POV"
              className="px-2 sm:px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md"
            >
              exit pov
            </button>
          </div>
        </div>
      )}

      {/* Global Developer Tuner HUD (z-[60], hidden in Machinima mode) */}
      {isTunerVisible && !isMachinimaMode && (
        <Tuner
          isMarblesPage={true}
          marblesParams={marblesParams}
          onMarblesParamChange={handleMarblesParamChange}
          onResetMarblesParams={handleResetMarblesParams}
          onRedropMarbles={handleRedropMarbles}
          isSkateparkActive={isSkateparkActive}
          isArenaZoomed={isArenaZoomed}
          onToggleSkatepark={(active) => {
            setIsSkateparkActive(active)
            if (!active) {
              setIsMachinimaMode(false)
              setFocusedMarbleIndex(null)
              setIsBulletTime(false)
            }
          }}
          onToggleArenaZoom={(zoomed) => setIsArenaZoomed(zoomed)}
          onRegenerateSkatepark={handleRegenerateSkatepark}
          {...tunerShellProps}
        />
      )}
    </main>
  )
}
