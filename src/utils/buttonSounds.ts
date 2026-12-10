import { load, setPath } from 'button-sounds'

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
