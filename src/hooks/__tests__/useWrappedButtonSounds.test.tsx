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

import { useButtonSounds } from 'button-sounds/react'
import { SoundProvider, SOUND_MUTED_STORAGE_KEY } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'

const WrapperProbe: React.FC<{ soundName?: 'hi75-medium' | 'tonal-on' | 'hi75-knob' }> = ({
  soundName = 'hi75-medium',
}) => {
  const { play } = useWrappedButtonSounds(soundName)
  return (
    <button type="button" data-testid="probe-play" onClick={play}>
      play
    </button>
  )
}

describe('useWrappedButtonSounds & SoundContext', () => {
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
  })

  afterEach(() => {
    window.localStorage.removeItem(SOUND_MUTED_STORAGE_KEY)
  })

  it('routes sounds through useButtonSounds with pitchVariation 0.1 and checks mute toggle', () => {
    const { getByTestId } = render(
      <SoundProvider>
        <SoundToggle />
        <WrapperProbe soundName="hi75-medium" />
      </SoundProvider>
    )

    expect(useButtonSounds).toHaveBeenCalledWith(
      expect.objectContaining({ current: expect.any(HTMLButtonElement) }),
      'hi75-medium',
      expect.objectContaining({ volume: 0.45, pitchVariation: 0.1 })
    )

    fireEvent.click(getByTestId('probe-play'))
    expect(triggerSpy).toHaveBeenCalledTimes(1)

    fireEvent.click(getByTestId('sound-toggle-button'))
    expect(getByTestId('sound-toggle-button')).toHaveAttribute('aria-pressed', 'true')
    expect(window.localStorage.getItem(SOUND_MUTED_STORAGE_KEY)).toBe('true')
    expect(triggerSpy).toHaveBeenCalledTimes(1)

    fireEvent.click(getByTestId('probe-play'))
    expect(triggerSpy).toHaveBeenCalledTimes(1)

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
      <SoundProvider>
        <SoundToggle />
      </SoundProvider>
    )
    expect(getByTestId('sound-toggle-button')).toHaveAttribute('aria-pressed', 'true')
  })
})
