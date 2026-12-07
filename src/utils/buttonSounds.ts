import { useCallback, useRef } from 'react'
import { load, setPath } from 'button-sounds'
import { useButtonSounds, type SoundName, type WireUpOptions } from 'button-sounds/react'
import { useSound } from '@/context/SoundContext'

const rawBase = import.meta.env.BASE_URL || '/'
const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
export const BUTTON_SOUNDS_BASE_PATH = `${normalizedBase}sounds/btn`

export const DEFAULT_SOUND_VOLUME = 0.45
export const DEFAULT_PITCH_VARIATION = 0.1

setPath(BUTTON_SOUNDS_BASE_PATH)

let preloaded = false

function canUseWebAudioRuntime(): boolean {
  if (typeof window === 'undefined') return false
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false
  }
  return true
}

/**
 * Eagerly preloads UI sound sprites in browser runtimes so first interaction has zero decode lag.
 */
export function preloadUiSounds(): void {
  if (preloaded || !canUseWebAudioRuntime() || typeof Audio === 'undefined') return
  preloaded = true
  try {
    load('hi75-medium')
    load('tonal-on')
    load('hi75-knob')
  } catch {
    // Ignore audio initialization failures in restricted environments
  }
}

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
  triggerRef: React.RefObject<HTMLButtonElement | null>
} {
  const { isMuted } = useSound()
  const isMutedRef = useRef(isMuted)
  isMutedRef.current = isMuted

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const nullRef = useRef<HTMLButtonElement | null>(null)
  if (!triggerRef.current && typeof document !== 'undefined') {
    triggerRef.current = document.createElement('button')
  }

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

  return { play, triggerRef }
}
