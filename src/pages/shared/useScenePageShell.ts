import { useState } from 'react'
import { useTheme } from '@/context/ThemeContext'
import { usePowerManager } from '@/hooks/usePowerManager'
import { useTuner } from '@/features/tuner/TunerContext'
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

function readInitialStandaloneTuner(queryParams: Record<string, string>): boolean {
  try {
    if (
      queryParams.tuner === 'true' ||
      queryParams.tuner === '1' ||
      queryParams.debug === 'true'
    ) {
      return true
    }
    return (
      window.localStorage.getItem('trongngyn_tuner_visible') === 'true' ||
      window.localStorage.getItem('antigravity_tuner_visible') === 'true'
    )
  } catch {
    return false
  }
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
    standaloneTunerFallback ? readInitialStandaloneTuner(queryParams) : false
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
      setIsAnimationPaused(typeof paused === 'boolean' ? paused : !isAnimationPaused),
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
