const HAPTIC_COOLDOWN_MS = 80
let lastHapticTimestamp = -Infinity

/**
 * Triggers a brief tactile selection tick on supported mobile browsers/WebViews
 * with a minimum cooldown to prevent double-pulses on boundary jitter.
 * Returns `true` whenever a selection tick fires (after cooldown), even if
 * `navigator.vibrate` is unavailable on the current platform.
 */
export function triggerSelectionHaptic(durationMs = 12): boolean {
  const now = Date.now()
  if (now - lastHapticTimestamp < HAPTIC_COOLDOWN_MS) {
    return false
  }
  lastHapticTimestamp = now
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs)
    } catch {
      // Ignore restricted vibration calls when user activation or permission is absent
    }
  }
  return true
}

export function resetHapticCooldown(): void {
  lastHapticTimestamp = -Infinity
}
