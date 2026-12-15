import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { requestIdlePreloadUiSounds } from '@/utils/buttonSounds'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'
import { useTunerParamState } from '@/pages/shared/useScenePageShell'
import {
  buildSortedPovIndices,
  nextSkateparkSeed,
  stepSortedPovIndex,
} from '@/pages/marbles/marblesPageMath'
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

export { buildSortedPovIndices, nextSkateparkSeed, stepSortedPovIndex }

/**
 * Manages `/marbles` scene parameters, marble shuffle/redrop, skatepark arena zoom,
 * 3rd-person POV cycling, bullet time, machinima mode, and idle sound preloading.
 */
export function useMarblesPageState(queryParams: Record<string, string> | undefined) {
  const [initialTextureQuality] = useState(() => resolveInitialMarbleTextureQuality(queryParams))
  const [marblesParams, handleMarblesParamChange, resetTunerParams] =
    useTunerParamState<MarblesSceneParams>(() => ({
      ...DEFAULT_MARBLES_PARAMS,
      marbleTextureQuality: initialTextureQuality,
    }))
  const [marbleSpecs, setMarbleSpecs] = useState<MarbleSpec[]>(() =>
    queryParams?.random === 'false' ? MARBLE_SPECS : randomizeMarbleSpecs(MARBLE_SPECS)
  )
  const [dropTrigger, setDropTrigger] = useState(0)
  const [isArenaZoomed, setIsArenaZoomed] = useState(false)
  const [isSkateparkActive, setIsSkateparkActive] = useState(false)
  const [focusedMarbleIndex, setFocusedMarbleIndex] = useState<number | null>(null)
  const [isBulletTime, setIsBulletTime] = useState(false)
  const [isMachinimaMode, setIsMachinimaMode] = useState(false)
  const [skateparkSeed, setSkateparkSeed] = useState<number>(() =>
    Math.max(1, Math.floor(Math.random() * 100000))
  )

  const focusedMarbleIndexRef = useRef<number | null>(null)
  const isMachinimaModeRef = useRef(false)
  focusedMarbleIndexRef.current = focusedMarbleIndex
  isMachinimaModeRef.current = isMachinimaMode

  const sortedPovIndices = useMemo(() => buildSortedPovIndices(marbleSpecs), [marbleSpecs])
  const skyHorizonRef = useRef<number>(46)
  const glitchOverlayRef = useRef<HTMLDivElement | null>(null)
  const { play: playMarbleCycleSound } = useWrappedButtonSounds('tonal-on')

  const handleSkyHorizonChange = useCallback((pct: number) => {
    skyHorizonRef.current = pct
    if (glitchOverlayRef.current) {
      glitchOverlayRef.current.style.height = `${pct}%`
    }
  }, [])

  useEffect(() => requestIdlePreloadUiSounds(), [])

  const handleResetMarblesParams = useCallback(() => {
    resetTunerParams()
    setIsArenaZoomed(false)
    setIsSkateparkActive(false)
    setFocusedMarbleIndex(null)
    setIsBulletTime(false)
    setIsMachinimaMode(false)
  }, [resetTunerParams])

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
      const next = stepSortedPovIndex(sortedPovIndices, focusedMarbleIndexRef.current, delta)
      if (next === null) return
      focusedMarbleIndexRef.current = next
      setFocusedMarbleIndex(next)
      playMarbleCycleSound()
    },
    [sortedPovIndices, playMarbleCycleSound]
  )

  const handlePinchIn = useCallback(() => {
    setIsArenaZoomed(true)
    setIsSkateparkActive(true)
  }, [])

  const handlePinchOut = useCallback(() => {
    setIsArenaZoomed(false)
  }, [])

  const handleTriggerMayhem = useCallback(() => {
    setIsArenaZoomed(true)
    setIsSkateparkActive(true)
  }, [])

  const handleToggleSkatepark = useCallback((active: boolean) => {
    setIsSkateparkActive(active)
    if (!active) {
      setIsMachinimaMode(false)
      setFocusedMarbleIndex(null)
      setIsBulletTime(false)
    }
  }, [])

  const handleRegenerateSkatepark = useCallback(() => {
    setIsSkateparkActive(true)
    setSkateparkSeed(nextSkateparkSeed)
  }, [])

  const isPovActive = isSkateparkActive && focusedMarbleIndex !== null
  const focusedMarbleId =
    focusedMarbleIndex !== null ? marbleSpecs[focusedMarbleIndex]?.id : undefined

  return {
    marblesParams,
    marbleSpecs,
    dropTrigger,
    isArenaZoomed,
    setIsArenaZoomed,
    isSkateparkActive,
    focusedMarbleIndex,
    isBulletTime,
    isMachinimaMode,
    setIsMachinimaMode,
    skateparkSeed,
    skyHorizonRef,
    glitchOverlayRef,
    isPovActive,
    focusedMarbleId,
    handleSkyHorizonChange,
    handleMarblesParamChange,
    handleResetMarblesParams,
    handleRedropMarbles,
    handleSelectPovMarble,
    handleExitPov,
    handleEscapePov,
    handleExitMachinima,
    handleCyclePovMarble,
    handlePinchOut,
    handlePinchIn,
    handleTriggerMayhem,
    handleToggleSkatepark,
    handleRegenerateSkatepark,
  }
}
