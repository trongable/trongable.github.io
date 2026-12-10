import { describe, it, expect, afterEach } from 'vitest'
import {
  TUNER_STORAGE_KEY,
  LEGACY_TUNER_STORAGE_KEY,
  hasTunerQueryFlag,
  readInitialTunerVisibility,
  persistTunerVisibility,
  clearTunerVisibilityStorage,
} from '@/features/tuner/tunerStorage'

describe('tunerStorage', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  it('detects ?tuner=true|1 and ?debug=true query flags', () => {
    expect(hasTunerQueryFlag({ tuner: 'true' })).toBe(true)
    expect(hasTunerQueryFlag({ tuner: '1' })).toBe(true)
    expect(hasTunerQueryFlag({ debug: 'true' })).toBe(true)
    expect(hasTunerQueryFlag({ tuner: 'false' })).toBe(false)
    expect(hasTunerQueryFlag(undefined)).toBe(false)
  })

  it('persists visibility and clears both current and legacy storage keys on hide', () => {
    expect(readInitialTunerVisibility(undefined)).toBe(false)
    window.localStorage.setItem(LEGACY_TUNER_STORAGE_KEY, 'true')
    expect(readInitialTunerVisibility(undefined)).toBe(true)

    persistTunerVisibility(true)
    expect(window.localStorage.getItem(TUNER_STORAGE_KEY)).toBe('true')

    persistTunerVisibility(false)
    expect(window.localStorage.getItem(TUNER_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(LEGACY_TUNER_STORAGE_KEY)).toBeNull()

    window.localStorage.setItem(TUNER_STORAGE_KEY, 'true')
    clearTunerVisibilityStorage()
    expect(window.localStorage.getItem(TUNER_STORAGE_KEY)).toBeNull()
  })
})
