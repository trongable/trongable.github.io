import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'

vi.mock('button-sounds', () => ({
  load: vi.fn(),
  setPath: vi.fn(),
}))

vi.mock('button-sounds/react', () => ({
  useButtonSounds: vi.fn(),
}))

import { load, setPath } from 'button-sounds'
import { useButtonSounds } from 'button-sounds/react'
import { SoundProvider, SOUND_MUTED_STORAGE_KEY } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import {
  BUTTON_SOUNDS_BASE_PATH,
  preloadUiSounds,
  useWrappedButtonSounds,
} from '@/utils/buttonSounds'

const WrapperProbe: React.FC<{ soundName?: 'hi75-medium' | 'tonal-on' | 'hi75-knob' }> = ({
  soundName = 'hi75-medium',
}) => {
  const { play } = useWrappedButtonSounds(soundName)
  return React.createElement(
    'button',
    { type: 'button', 'data-testid': 'probe-play', onClick: play },
    'play'
  )
}

describe('buttonSounds wrapper & SoundContext', () => {
  const originalNavigator = window.navigator
  let triggerSpy: ReturnType<typeof vi.fn<() => void>>

  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.removeItem(SOUND_MUTED_STORAGE_KEY)
    triggerSpy = vi.fn<() => void>()
    vi.mocked(useButtonSounds).mockImplementation((ref) => {
      React.useEffect(() => {
        const el = ref.current
        if (!el) return
        const onDown = () => triggerSpy()
        el.addEventListener('pointerdown', onDown)
        return () => el.removeEventListener('pointerdown', onDown)
      }, [ref])
    })
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: { ...originalNavigator, userAgent: 'Mozilla/5.0 Chrome/125.0.0.0' },
    })
  })

  afterEach(() => {
    window.localStorage.removeItem(SOUND_MUTED_STORAGE_KEY)
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: originalNavigator,
    })
  })

  it('points button-sounds to self-hosted public audio assets', () => {
    expect(BUTTON_SOUNDS_BASE_PATH).toMatch(/sounds\/btn$/)
    expect(setPath).toBeDefined()
  })

  it('routes sounds through useButtonSounds with pitchVariation 0.1 and checks mute toggle', () => {
    const { getByTestId } = render(
      React.createElement(
        SoundProvider,
        null,
        React.createElement(SoundToggle),
        React.createElement(WrapperProbe, { soundName: 'hi75-medium' })
      )
    )

    expect(useButtonSounds).toHaveBeenCalledWith(
      expect.objectContaining({ current: expect.any(HTMLButtonElement) }),
      'hi75-medium',
      expect.objectContaining({ volume: 0.45, pitchVariation: 0.1 })
    )

    fireEvent.click(getByTestId('probe-play'))
    expect(triggerSpy).toHaveBeenCalledTimes(1)

    // Mute via top-right toggle: stays silent on mute, blocks playback, and persists 'true'
    fireEvent.click(getByTestId('sound-toggle-button'))
    expect(getByTestId('sound-toggle-button')).toHaveAttribute('aria-pressed', 'true')
    expect(window.localStorage.getItem(SOUND_MUTED_STORAGE_KEY)).toBe('true')
    expect(triggerSpy).toHaveBeenCalledTimes(1)

    fireEvent.click(getByTestId('probe-play'))
    expect(triggerSpy).toHaveBeenCalledTimes(1)

    // Unmute plays toggle-on feedback once, persists 'false', and restores playback
    fireEvent.click(getByTestId('sound-toggle-button'))
    expect(getByTestId('sound-toggle-button')).toHaveAttribute('aria-pressed', 'false')
    expect(window.localStorage.getItem(SOUND_MUTED_STORAGE_KEY)).toBe('false')
    expect(triggerSpy).toHaveBeenCalledTimes(2)

    fireEvent.click(getByTestId('probe-play'))
    expect(triggerSpy).toHaveBeenCalledTimes(3)
  })

  it('restores persisted mute state across reloads', () => {
    window.localStorage.setItem(SOUND_MUTED_STORAGE_KEY, 'true')
    const { getByTestId } = render(
      React.createElement(SoundProvider, null, React.createElement(SoundToggle))
    )
    expect(getByTestId('sound-toggle-button')).toHaveAttribute('aria-pressed', 'true')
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
