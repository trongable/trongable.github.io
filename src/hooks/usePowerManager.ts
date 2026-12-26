import { useState, useEffect, useCallback } from 'react'
import { safeGetStorageItem, safeSetStorageItem } from '@/utils/storageUtils'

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

export const POWER_MODE_STORAGE_KEY = 'trongngyn_power_mode'
const STANDARD_DPR: [number, number] = [1, 2]

function normalizePowerMode(mode: string | null | undefined): PowerMode {
  return mode === 'eco' ? 'eco' : 'standard'
}

export function getStoredPowerMode(): PowerMode {
  return normalizePowerMode(safeGetStorageItem(POWER_MODE_STORAGE_KEY))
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
    safeSetStorageItem(POWER_MODE_STORAGE_KEY, normalized)
  }, [])

  // Derive target FPS and DPR based on mode and tab visibility
  const isSleeping = !isDocumentVisible

  let targetFps: number | null = null // null = uncapped native display refresh rate (120Hz/144Hz)
  let targetDpr: number | [number, number] = STANDARD_DPR

  if (isSleeping) {
    targetFps = 0
    targetDpr = 1.0
  } else if (powerMode === 'eco') {
    targetFps = null // Uncapped native refresh rate
    targetDpr = 1.0 // Reduced DPR (75% pixel workload reduction)
  } else {
    // 'standard' (default): native refresh rate + full Retina DPR clamped to [1, 2]
    targetFps = null
    targetDpr = STANDARD_DPR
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
