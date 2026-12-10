import {
  safeGetStorageItem,
  safeRemoveStorageItem,
  safeSetStorageItem,
} from '@/utils/storageUtils'

export const TUNER_STORAGE_KEY = 'trongngyn_tuner_visible'
export const LEGACY_TUNER_STORAGE_KEY = 'antigravity_tuner_visible'

/**
 * Checks whether `?tuner=true|1` or `?debug=true` is enabled in route query params.
 */
export function hasTunerQueryFlag(queryParams: Record<string, string> | undefined): boolean {
  return (
    queryParams?.tuner === 'true' ||
    queryParams?.tuner === '1' ||
    queryParams?.debug === 'true'
  )
}

/**
 * Resolves initial Tuner HUD visibility from URL query params or persisted storage.
 */
export function readInitialTunerVisibility(
  queryParams: Record<string, string> | undefined
): boolean {
  if (hasTunerQueryFlag(queryParams)) return true
  return (
    safeGetStorageItem(TUNER_STORAGE_KEY) === 'true' ||
    safeGetStorageItem(LEGACY_TUNER_STORAGE_KEY) === 'true'
  )
}

/**
 * Persists Tuner HUD visibility (removing legacy keys when hidden).
 */
export function persistTunerVisibility(visible: boolean): void {
  if (visible) {
    safeSetStorageItem(TUNER_STORAGE_KEY, 'true')
  } else {
    safeRemoveStorageItem(TUNER_STORAGE_KEY)
    safeRemoveStorageItem(LEGACY_TUNER_STORAGE_KEY)
  }
}

/**
 * Clears all stored Tuner visibility keys.
 */
export function clearTunerVisibilityStorage(): void {
  safeRemoveStorageItem(TUNER_STORAGE_KEY)
  safeRemoveStorageItem(LEGACY_TUNER_STORAGE_KEY)
}
