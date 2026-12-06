import { useState, useEffect, useCallback } from 'react'

export type PowerMode = 'standard' | 'eco'
export type CanvasFrameloopMode = 'always' | 'demand' | 'never'

/**
 * Resolves the R3F `<Canvas frameloop>` mode from tab sleep, pause state, and optional FPS cap.
 */
export function resolveCanvasFrameloop(
  isSleeping: boolean,
  isPaused: boolean,
  targetFps: number | null
): CanvasFrameloopMode {
  if (isSleeping) return 'never'
  return isPaused || targetFps !== null ? 'demand' : 'always'
}

export interface PowerState {
  isDocumentVisible: boolean
  powerMode: PowerMode
  setPowerMode: (mode: PowerMode) => void
  targetFps: number | null // null means uncapped (native refresh rate e.g. 120Hz/144Hz)
  targetDpr: number | [number, number]
  isSleeping: boolean
}

const STORAGE_KEY = 'trongngyn_power_mode'

function normalizePowerMode(mode: string | null | undefined): PowerMode {
  return mode === 'eco' ? 'eco' : 'standard'
}

export function getStoredPowerMode(): PowerMode {
  if (typeof window === 'undefined') return 'standard'
  try {
    return normalizePowerMode(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    // Ignore localStorage access errors
  }
  return 'standard'
}

export function usePowerManager(): PowerState {
  const [isDocumentVisible, setIsDocumentVisible] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true
    return document.visibilityState === 'visible'
  })

  const [powerMode, setPowerModeState] = useState<PowerMode>(() => getStoredPowerMode())

  // Page Visibility API
  useEffect(() => {
    if (typeof document === 'undefined') return

    const handleVisibilityChange = () => {
      setIsDocumentVisible(document.visibilityState === 'visible')
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  const setPowerMode = useCallback((mode: PowerMode) => {
    const normalized = normalizePowerMode(mode)
    setPowerModeState(normalized)
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized)
    } catch {
      // Ignore localStorage errors
    }
  }, [])

  // Derive target FPS and DPR based on mode and tab visibility
  const isSleeping = !isDocumentVisible

  let targetFps: number | null = null // null = uncapped native display refresh rate (120Hz/144Hz)
  let targetDpr: number | [number, number] = [1, 2]

  if (isSleeping) {
    targetFps = 0
    targetDpr = 1.0
  } else if (powerMode === 'eco') {
    targetFps = null // Uncapped native refresh rate
    targetDpr = 1.0 // Reduced DPR (75% pixel workload reduction)
  } else {
    // 'standard' (default): native refresh rate + full Retina DPR clamped to [1, 2]
    targetFps = null
    targetDpr = [1, 2]
  }

  return {
    isDocumentVisible,
    powerMode,
    setPowerMode,
    targetFps,
    targetDpr,
    isSleeping,
  }
}
