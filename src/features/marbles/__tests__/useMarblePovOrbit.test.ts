import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import { POV_WHEEL_IDLE_MS } from '@/features/marbles/math/marblePovMath'
import { useMarblePovOrbit } from '@/features/marbles/hooks/useMarblePovOrbit'

describe('useMarblePovOrbit', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('pans targetYaw and targetRawPitch on two-finger touchpad wheel gestures and clears isWheelPanning on idle', () => {
    vi.useFakeTimers()
    let latestOrbit: ReturnType<typeof useMarblePovOrbit>['orbitRef'] | null = null

    const Harness: React.FC = () => {
      const ref = React.useRef<HTMLDivElement>(null)
      const { orbitRef } = useMarblePovOrbit({ containerRef: ref, isActive: true })
      latestOrbit = orbitRef
      return React.createElement('div', { ref, 'data-testid': 'pov-orbit-surface' })
    }

    const { getByTestId } = render(React.createElement(Harness))
    const surface = getByTestId('pov-orbit-surface')
    const initialYaw = latestOrbit!.current.targetYaw
    const initialPitch = latestOrbit!.current.targetRawPitch

    fireEvent.wheel(surface, { deltaX: 120, deltaY: -80 })
    expect(latestOrbit!.current.targetYaw).toBeGreaterThan(initialYaw)
    expect(latestOrbit!.current.targetRawPitch).toBeGreaterThan(initialPitch)
    expect(latestOrbit!.current.isWheelPanning).toBe(true)

    act(() => {
      vi.advanceTimersByTime(POV_WHEEL_IDLE_MS + 10)
    })
    expect(latestOrbit!.current.isWheelPanning).toBe(false)
  })
})
