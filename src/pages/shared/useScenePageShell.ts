import { useCallback, useState } from 'react'
import { useTheme } from '@/context/ThemeContext'
import { usePowerManager } from '@/hooks/usePowerManager'
import { useTuner } from '@/features/tuner/TunerContext'
import { readInitialTunerVisibility } from '@/features/tuner/tunerStorage'
import { useGlitchScheduler } from '@/features/effects/useGlitchScheduler'

/**
 * Parses the shared `?paused=true|1` and `?pause=true|1` route query parameters.
 */
export function parsePauseQueryParam(queryParams: Record<string, string> | undefined): boolean {
  return (
    queryParams?.paused === 'true' ||
    queryParams?.paused === '1' ||
    queryParams?.pause === 'true' ||
    queryParams?.pause === '1'
  )
}

export interface UseScenePageShellOptions {
  queryParams: Record<string, string>
  /** Enables standalone localStorage/query fallback when rendered outside `TunerProvider` (HomePage). */
  standaloneTunerFallback?: boolean
  /** Disables glitch timer scheduling on pages without GPU glitch overlays (AngelPage). */
  enableGlitch?: boolean
  /** Temporarily pauses periodic glitch bursts (e.g., while Gallery theater overlay is open). */
  pauseGlitchWhen?: boolean
  /** Overrides initial pause check when a route uses stricter query matching. */
  initialPaused?: boolean
}

/**
 * Consolidates shared 3D route shell state: theme, power manager, Tuner HUD visibility,
 * pause state, optional glitch scheduling, and ready-to-spread `<Tuner>` props.
 */
export function useScenePageShell({
  queryParams,
  standaloneTunerFallback = false,
  enableGlitch = true,
  pauseGlitchWhen = false,
  initialPaused,
}: UseScenePageShellOptions) {
  const theme = useTheme()
  const power = usePowerManager()
  const tunerContext = useTuner()

  const [localTunerVisible, setLocalTunerVisible] = useState<boolean>(() =>
    standaloneTunerFallback ? readInitialTunerVisibility(queryParams) : false
  )

  const useLocalTuner = standaloneTunerFallback && tunerContext.isStandAlone
  const isTunerVisible = useLocalTuner ? localTunerVisible : tunerContext.isTunerVisible
  const setIsTunerVisible = useLocalTuner ? setLocalTunerVisible : tunerContext.setIsTunerVisible

  const isPauseParam = initialPaused ?? parsePauseQueryParam(queryParams)
  const [isAnimationPaused, setIsAnimationPaused] = useState<boolean>(() => isPauseParam)

  const glitch = useGlitchScheduler({
    isDocumentVisible: power.isDocumentVisible,
    isAnimationPaused: !enableGlitch || isAnimationPaused || pauseGlitchWhen,
    isThemeLocked: theme.isThemeLocked,
    randomizeTheme: theme.randomizeTheme,
  })

  const tunerBaseProps = {
    currentThemeId: theme.currentTheme.id,
    currentThemePrimary: theme.currentTheme.primary,
    currentThemeHighlight: theme.currentTheme.highlight,
    onThemeChange: theme.setTheme,
    onCustomColorChange: theme.setCustomColor,
    isThemeLocked: theme.isThemeLocked,
    onToggleThemeLock: theme.setIsThemeLocked,
    powerMode: power.powerMode,
    onPowerModeChange: power.setPowerMode,
    targetFps: power.targetFps,
    targetDpr: power.targetDpr,
    onClose: () => setIsTunerVisible(false),
  }

  const tunerShellProps = {
    ...tunerBaseProps,
    glitchInterval: glitch.glitchInterval,
    onGlitchIntervalChange: glitch.setGlitchInterval,
    imageRate: glitch.glitchImageRate,
    onImageRateChange: glitch.setGlitchImageRate,
    onTriggerGlitch: glitch.handleTriggerGlitchBurst,
    isPaused: isAnimationPaused,
    onTogglePause: (paused?: boolean) =>
      setIsAnimationPaused((prev) => (typeof paused === 'boolean' ? paused : !prev)),
  }

  return {
    ...theme,
    ...power,
    isTunerVisible,
    setIsTunerVisible,
    isPauseParam,
    isAnimationPaused,
    setIsAnimationPaused,
    ...glitch,
    tunerBaseProps,
    tunerShellProps,
  }
}

/**
 * Shared `[params, handleParamChange, handleResetParams]` hook for scene-specific Tuner parameter bags.
 */
export function useTunerParamState<T extends object>(initialState: T | (() => T)) {
  const [params, setParams] = useState<T>(initialState)

  const handleParamChange = useCallback(<K extends keyof T>(key: K, val: T[K]) => {
    setParams((prev) => ({ ...prev, [key]: val }))
  }, [])

  const handleResetParams = useCallback(() => {
    setParams(typeof initialState === 'function' ? (initialState as () => T)() : initialState)
  }, [initialState])

  return [params, handleParamChange, handleResetParams] as const
}
