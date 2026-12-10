import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { preloadUiSounds } from '@/utils/buttonSounds'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'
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

export function buildSortedPovIndices(specs: readonly MarbleSpec[]): number[] {
  return specs
    .map((spec, idx) => ({ id: spec.id, idx }))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
    .map((entry) => entry.idx)
}

export function stepSortedPovIndex(
  sortedIndices: readonly number[],
  currentIdx: number | null,
  delta: -1 | 1
): number | null {
  const count = sortedIndices.length
  if (count === 0) return null
  const orderPos = currentIdx === null ? 0 : sortedIndices.indexOf(currentIdx)
  const safePos = orderPos >= 0 ? orderPos : 0
  return sortedIndices[(safePos + delta + count) % count]
}

export function nextSkateparkSeed(prev: number): number {
  return (prev * 1103515245 + 12345) >>> 0 || 1337
}

/**
 * Manages `/marbles` scene parameters, marble shuffle/redrop, skatepark arena zoom,
 * 3rd-person POV cycling, bullet time, machinima mode, and idle sound preloading.
 */
export function useMarblesPageState(queryParams: Record<string, string> | undefined) {
  const [initialTextureQuality] = useState(() => resolveInitialMarbleTextureQuality(queryParams))
  const [marblesParams, setMarblesParams] = useState<MarblesSceneParams>(() => ({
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
  }, [initialTextureQuality])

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

  const handlePinchOut = useCallback(() => {
    setIsArenaZoomed(true)
    setIsSkateparkActive(true)
  }, [])

  const handlePinchIn = useCallback(() => {
    setIsArenaZoomed(false)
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
    handleToggleSkatepark,
    handleRegenerateSkatepark,
  }
}
