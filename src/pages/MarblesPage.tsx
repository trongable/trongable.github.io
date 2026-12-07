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
  const [focusedMarbleIndex, setFocusedMarbleIndex] = useState<number | null>(null)
  const [isBulletTime, setIsBulletTime] = useState(false)
  const focusedMarbleIndexRef = useRef<number | null>(null)
  focusedMarbleIndexRef.current = focusedMarbleIndex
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
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
  }, [])

  const handleRedropMarbles = useCallback(() => {
    setMarbleSpecs(randomizeMarbleSpecs(MARBLE_SPECS))
    setDropTrigger((prev) => prev + 1)
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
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
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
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
          focusedMarbleIndex={focusedMarbleIndex}
          isBulletTime={isBulletTime}
          onSelectPovMarble={handleSelectPovMarble}
          onExitPov={handleExitPov}
          onPinchOut={handlePinchOut}
          onPinchIn={handlePinchIn}
          onSkyHorizonChange={handleSkyHorizonChange}
        />
      </div>

      {/* Minimalist 3rd-Person POV & Bullet Time HUD */}
      {isSkateparkActive && focusedMarbleIndex !== null && (
        <div
          data-testid="marbles-pov-hud"
          className="fixed bottom-6 left-6 z-40 flex items-center gap-2.5 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)]"
        >
          <div className="flex items-center gap-1 px-1.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 backdrop-blur-md">
            <button
              type="button"
              onClick={() => handleCyclePovMarble(-1)}
              aria-label="Previous marble POV"
              className="p-0.5 rounded hover:bg-[var(--theme-primary)]/15 hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="px-1">pov · {marbleSpecs[focusedMarbleIndex]?.id ?? 'marble'}</span>
            <button
              type="button"
              onClick={() => handleCyclePovMarble(1)}
              aria-label="Next marble POV"
              className="p-0.5 rounded hover:bg-[var(--theme-primary)]/15 hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          {isBulletTime && (
            <span
              data-testid="marbles-bullet-time-badge"
              className="px-2.5 py-1 rounded border border-[var(--theme-highlight)]/60 bg-[var(--theme-primary)]/15 text-[var(--theme-highlight)] backdrop-blur-md"
            >
              bullet time
            </span>
          )}
          <button
            type="button"
            onClick={handleExitPov}
            aria-label="Exit 3rd person POV"
            className="px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md"
          >
            exit pov
          </button>
        </div>
      )}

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
          onToggleSkatepark={(active) => {
            setIsSkateparkActive(active)
            if (!active) {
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
