// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('button-sounds', () => ({
  load: vi.fn(),
  setPath: vi.fn(),
}))

import { load, setPath } from 'button-sounds'
import {
  BUTTON_SOUNDS_BASE_PATH,
  preloadUiSounds,
  resetPreloadedUiSounds,
} from '@/utils/buttonSounds'

describe('buttonSounds preloadUiSounds', () => {
  const originalNavigator = window.navigator

  beforeEach(() => {
    vi.clearAllMocks()
    resetPreloadedUiSounds()
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: { ...originalNavigator, userAgent: 'Mozilla/5.0 Chrome/125.0.0.0' },
    })
  })

  afterEach(() => {
    resetPreloadedUiSounds()
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: originalNavigator,
    })
  })

  it('points button-sounds to self-hosted public audio assets', () => {
    expect(BUTTON_SOUNDS_BASE_PATH).toMatch(/sounds\/btn$/)
    expect(setPath).toBeDefined()
  })

  it('preloads hi75-medium, tonal-on, and hi75-knob once in browser runtimes', () => {
    const origAudio = globalThis.Audio
    globalThis.Audio = vi.fn() as unknown as typeof Audio
    try {
      preloadUiSounds()
      expect(load).toHaveBeenCalledWith('hi75-medium')
      expect(load).toHaveBeenCalledWith('tonal-on')
      expect(load).toHaveBeenCalledWith('hi75-knob')
    } finally {
      globalThis.Audio = origAudio
    }
  })
})
