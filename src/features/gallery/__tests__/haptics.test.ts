// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { triggerSelectionHaptic, resetHapticCooldown } from '@/features/gallery/chamber/haptics'

describe('haptics utility', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetHapticCooldown()
  })

  afterEach(() => {
    vi.useRealTimers()
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  it('triggers navigator.vibrate and suppresses rapid double pulses within 80ms cooldown', () => {
    const vibrateMock = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrateMock,
      configurable: true,
      writable: true,
    })

    expect(triggerSelectionHaptic(12)).toBe(true)
    expect(vibrateMock).toHaveBeenCalledTimes(1)
    expect(vibrateMock).toHaveBeenCalledWith(12)

    // Immediate second call within 80ms is suppressed
    vi.advanceTimersByTime(40)
    expect(triggerSelectionHaptic(12)).toBe(false)
    expect(vibrateMock).toHaveBeenCalledTimes(1)

    // After cooldown expires (>= 80ms), next pulse fires cleanly
    vi.advanceTimersByTime(45)
    expect(triggerSelectionHaptic(12)).toBe(true)
    expect(vibrateMock).toHaveBeenCalledTimes(2)
  })

  it('handles missing or throwing navigator.vibrate gracefully', () => {
    expect(() => triggerSelectionHaptic()).not.toThrow()

    Object.defineProperty(navigator, 'vibrate', {
      value: () => {
        throw new Error('Blocked')
      },
      configurable: true,
      writable: true,
    })

    expect(() => triggerSelectionHaptic()).not.toThrow()
  })
})
