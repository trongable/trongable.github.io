import { describe, it, expect, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useGlitchScheduler } from '@/features/effects/useGlitchScheduler'

describe('useGlitchScheduler', () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    window.matchMedia = originalMatchMedia
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('triggers manual burst and completes with theme randomization when unlocked', () => {
    vi.useFakeTimers()
    const randomizeTheme = vi.fn()

    const { result } = renderHook(() =>
      useGlitchScheduler({
        isDocumentVisible: true,
        isAnimationPaused: false,
        isThemeLocked: false,
        randomizeTheme,
      })
    )

    act(() => {
      result.current.handleTriggerGlitchBurst()
    })
    expect(result.current.isGlitching).toBe(true)

    act(() => {
      vi.advanceTimersByTime(1200)
    })
    expect(result.current.isGlitching).toBe(false)
    expect(randomizeTheme).toHaveBeenCalledTimes(1)
  })

  it('cancels active burst when document hides or pauses and skips under reduced motion', () => {
    vi.useFakeTimers()
    const randomizeTheme = vi.fn()

    const { result, rerender } = renderHook(
      ({ visible }: { visible: boolean }) =>
        useGlitchScheduler({
          isDocumentVisible: visible,
          isAnimationPaused: false,
          isThemeLocked: true,
          randomizeTheme,
        }),
      { initialProps: { visible: true } }
    )

    act(() => {
      result.current.handleTriggerGlitchBurst()
    })
    expect(result.current.isGlitching).toBe(true)

    rerender({ visible: false })
    expect(result.current.isGlitching).toBe(false)

    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: q.includes('prefers-reduced-motion'),
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    rerender({ visible: true })
    act(() => {
      result.current.handleTriggerGlitchBurst()
    })
    expect(result.current.isGlitching).toBe(false)
  })
})
