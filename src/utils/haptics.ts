const HAPTIC_COOLDOWN_MS = 80
let lastHapticTimestamp = -Infinity

/**
 * Triggers a brief tactile selection tick on supported mobile browsers/WebViews
 * with a minimum cooldown to prevent double-pulses on boundary jitter.
 */
export function triggerSelectionHaptic(durationMs = 12): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return
  }
  const now = Date.now()
  if (now - lastHapticTimestamp < HAPTIC_COOLDOWN_MS) {
    return
  }
  lastHapticTimestamp = now
  try {
    navigator.vibrate(durationMs)
  } catch {
    // Ignore restricted vibration calls when user activation or permission is absent
  }
}

export function resetHapticCooldown(): void {
  lastHapticTimestamp = -Infinity
}
