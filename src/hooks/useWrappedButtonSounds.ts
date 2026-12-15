import { useCallback, useRef, useState } from 'react'
import { useButtonSounds, type SoundName, type WireUpOptions } from 'button-sounds/react'
import { useSound } from '@/context/SoundContext'
import {
  DEFAULT_PITCH_VARIATION,
  DEFAULT_SOUND_VOLUME,
} from '@/utils/buttonSounds'

export interface WrappedButtonSoundsOptions extends Omit<WireUpOptions, 'pitchVariation'> {
  pitchVariation?: WireUpOptions['pitchVariation']
}

/**
 * Unified wrapper around `useButtonSounds` that enforces `pitchVariation: 0.1`
 * and checks the global mute/unmute sound toggle before playing any button sound.
 */
export function useWrappedButtonSounds(
  name: SoundName,
  options: WrappedButtonSoundsOptions = {}
): {
  play: () => void
} {
  const { isMuted } = useSound()
  const isMutedRef = useRef(isMuted)
  isMutedRef.current = isMuted

  const [triggerEl] = useState<HTMLButtonElement | null>(() =>
    typeof document !== 'undefined' ? document.createElement('button') : null
  )
  const triggerRef = useRef<HTMLButtonElement | null>(triggerEl)
  const nullRef = useRef<HTMLButtonElement | null>(null)

  const volume = options.volume ?? DEFAULT_SOUND_VOLUME
  const pitchVariation = options.pitchVariation ?? DEFAULT_PITCH_VARIATION

  useButtonSounds(isMuted ? nullRef : triggerRef, name, {
    ...options,
    volume: isMuted ? 0 : volume,
    pitchVariation,
  })

  const play = useCallback(() => {
    if (isMutedRef.current) return
    try {
      triggerRef.current?.dispatchEvent(new Event('pointerdown'))
    } catch {
      // Ignore playback errors in restricted environments
    }
  }, [])

  return { play }
}
