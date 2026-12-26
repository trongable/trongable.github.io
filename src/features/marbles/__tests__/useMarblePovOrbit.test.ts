import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, act } from '@testing-library/react'
import { POV_WHEEL_IDLE_MS } from '@/features/marbles/math/marblePovMath'
import { useMarblePovOrbit } from '@/features/marbles/hooks/useMarblePovOrbit'

describe('useMarblePovOrbit', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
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

  it('calls onPinchExitPov on 2-finger touch pinch-in and ctrl+wheel pinch-in without exiting on pinch-out', () => {
    const onExitPov = vi.fn()
    const onPinchExitPov = vi.fn()

    const Harness: React.FC = () => {
      const ref = React.useRef<HTMLDivElement>(null)
      useMarblePovOrbit({ containerRef: ref, isActive: true, onExitPov, onPinchExitPov })
      return React.createElement('div', { ref, 'data-testid': 'pov-orbit-surface' })
    }

    const { getByTestId } = render(React.createElement(Harness))
    const surface = getByTestId('pov-orbit-surface')

    // 2-finger pinch-out should not exit
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 100, clientY: 200 })
    fireEvent.pointerDown(surface, { pointerId: 2, clientX: 200, clientY: 200 })
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 320, clientY: 200 })
    expect(onPinchExitPov).not.toHaveBeenCalled()

    // 2-finger pinch-in should exit
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 180, clientY: 200 })
    expect(onPinchExitPov).toHaveBeenCalledTimes(1)
    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 2 })

    // ctrl+wheel pinch-out should not exit
    fireEvent.wheel(surface, { ctrlKey: true, deltaY: -60 })
    expect(onPinchExitPov).toHaveBeenCalledTimes(1)

    // ctrl+wheel pinch-in should exit
    fireEvent.wheel(surface, { ctrlKey: true, deltaY: 60 })
    expect(onPinchExitPov).toHaveBeenCalledTimes(2)
    expect(onExitPov).not.toHaveBeenCalled()
  })
})
