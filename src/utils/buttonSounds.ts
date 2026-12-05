import { load, press, setPath } from 'button-sounds'

const rawBase = import.meta.env.BASE_URL || '/'
const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
export const BUTTON_SOUNDS_BASE_PATH = `${normalizedBase}sounds/btn`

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
  } catch {
    // Ignore audio initialization failures in restricted environments
  }
}

function triggerButtonSound(name: 'hi75-medium' | 'tonal-on', volume = 0.45): void {
  if (!canUseWebAudioRuntime()) return
  try {
    press(name, { volume })
  } catch {
    // Ignore playback errors (e.g. blocked autoplay or headless environments)
  }
}

/**
 * Plays the tactile mechanical switch sound when clicking any badge on the Home scene.
 */
export function playBadgeClickSound(): void {
  triggerButtonSound('hi75-medium', 0.45)
}
