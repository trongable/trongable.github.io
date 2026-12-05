import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('button-sounds', () => ({
  load: vi.fn(),
  press: vi.fn(),
  setPath: vi.fn(),
}))

import { load, press, setPath } from 'button-sounds'
import {
  BUTTON_SOUNDS_BASE_PATH,
  playBadgeClickSound,
  preloadUiSounds,
} from '@/utils/buttonSounds'

describe('buttonSounds helper', () => {
  const originalNavigator = window.navigator

  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: { ...originalNavigator, userAgent: 'Mozilla/5.0 Chrome/125.0.0.0' },
    })
  })

  afterEach(() => {
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: originalNavigator,
    })
  })

  it('points button-sounds to self-hosted public audio assets', () => {
    expect(BUTTON_SOUNDS_BASE_PATH).toMatch(/sounds\/btn$/)
    expect(setPath).toBeDefined()
  })

  it('plays hi75-medium when a home badge is clicked', () => {
    playBadgeClickSound()
    expect(press).toHaveBeenCalledWith('hi75-medium', { volume: 0.45 })
  })

  it('preloads hi75-medium and tonal-on once in browser runtimes', () => {
    const origAudio = globalThis.Audio
    globalThis.Audio = vi.fn() as unknown as typeof Audio
    try {
      preloadUiSounds()
      expect(load).toHaveBeenCalledWith('hi75-medium')
      expect(load).toHaveBeenCalledWith('tonal-on')
    } finally {
      globalThis.Audio = origAudio
    }
  })
})
