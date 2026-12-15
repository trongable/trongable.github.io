import { describe, it, expect } from 'vitest'
import {
  resolveBadgeFrames,
  updateSwapPhase,
  type SwapImagePhase,
  type SwapStateRefs,
} from '@/features/topologies/badge/swapImageHelpers'
import { ANGEL_FRAMES, DCHC_FRAMES } from '@/features/topologies/config/badgeAssets'

function createSwapRefs(): SwapStateRefs {
  return {
    wasHoveredRef: { current: false },
    wasSwapGlitchingRef: { current: false },
    swapPhaseRef: { current: 'idle' as SwapImagePhase },
    hoverTransitionTimerRef: { current: 0 },
    persistedHoverIdxRef: { current: 0 },
    frameTimerRef: { current: 0 },
    frameIndexRef: { current: 0 },
    chromaticTimerRef: { current: 0 },
  }
}

describe('swapImageHelpers', () => {
  it('resolves explicit frames, angel flipbook, dchc swap frames, and single images', () => {
    expect(resolveBadgeFrames(['/a.png'], undefined, 'custom')).toEqual(['/a.png'])
    expect(resolveBadgeFrames(undefined, '/images/angel.png', 'angel')).toBe(ANGEL_FRAMES)
    expect(resolveBadgeFrames(undefined, undefined, 'dchc')).toBe(DCHC_FRAMES)
    expect(resolveBadgeFrames(undefined, '/custom.png', 'custom')).toEqual(['/custom.png'])
    expect(resolveBadgeFrames(undefined, undefined, 'about')).toEqual([])
  })

  it('advances hover-enter -> hover-hold -> hover-exit -> idle transitions', () => {
    const refs = createSwapRefs()

    expect(updateSwapPhase(refs, true, 5, true, false, false, 0.05)).toBe(true)
    expect(refs.swapPhaseRef.current).toBe('hover-enter')

    expect(updateSwapPhase(refs, true, 5, true, false, false, 0.25)).toBe(true)
    expect(refs.swapPhaseRef.current).toBe('hover-hold')

    expect(updateSwapPhase(refs, true, 5, false, false, false, 0.05)).toBe(true)
    expect(refs.swapPhaseRef.current).toBe('hover-exit')

    expect(updateSwapPhase(refs, true, 5, false, false, false, 0.25)).toBe(false)
    expect(refs.swapPhaseRef.current).toBe('idle')
  })
})
