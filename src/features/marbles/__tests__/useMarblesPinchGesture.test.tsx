import React, { useRef } from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { useMarblesPinchGesture } from '../hooks/useMarblesPinchGesture'

const PinchHarness: React.FC<{
  onPinchOut: () => void
  onPinchIn: () => void
  isPaused?: boolean
}> = ({ onPinchOut, onPinchIn, isPaused = false }) => {
  const ref = useRef<HTMLDivElement | null>(null)
  useMarblesPinchGesture({ containerRef: ref, isPaused, onPinchOut, onPinchIn })
  return (
    <div ref={ref} data-testid="pinch-surface">
      <div data-testid="geometry-tuner">tuner</div>
    </div>
  )
}

describe('useMarblesPinchGesture', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('triggers onPinchOut on 2-finger pinch spread and onPinchIn on 2-finger pinch squeeze', () => {
    const onPinchOut = vi.fn()
    const onPinchIn = vi.fn()
    const { getByTestId } = render(
      <PinchHarness onPinchOut={onPinchOut} onPinchIn={onPinchIn} />
    )

    const surface = getByTestId('pinch-surface')

    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 100, clientY: 200 })
    fireEvent.pointerDown(surface, { pointerId: 2, clientX: 200, clientY: 200 })

    // Pinch out: distance doubles from 100 to 220 (scale >= 1.12)
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 320, clientY: 200 })
    expect(onPinchOut).toHaveBeenCalledTimes(1)

    // Pinch in: distance shrinks below 0.88 of 220
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 170, clientY: 200 })
    expect(onPinchIn).toHaveBeenCalledTimes(1)

    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 2 })
  })

  it('supports wheel zoom gestures while ignoring wheel inside geometry tuner', () => {
    const onPinchOut = vi.fn()
    const onPinchIn = vi.fn()
    const { getByTestId } = render(
      <PinchHarness onPinchOut={onPinchOut} onPinchIn={onPinchIn} />
    )

    const surface = getByTestId('pinch-surface')
    const tuner = getByTestId('geometry-tuner')

    fireEvent.wheel(tuner, { deltaY: -80 })
    expect(onPinchOut).not.toHaveBeenCalled()

    fireEvent.wheel(surface, { deltaY: -60 })
    expect(onPinchOut).toHaveBeenCalledTimes(1)

    fireEvent.wheel(surface, { deltaY: 60 })
    expect(onPinchIn).toHaveBeenCalledTimes(1)
  })
})
