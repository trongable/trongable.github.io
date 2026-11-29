import { describe, it, expect, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useMarbleTiltSensor } from '../hooks/useMarbleTiltSensor'

describe('useMarbleTiltSensor', () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).DeviceOrientationEvent
    delete (window as unknown as Record<string, unknown>).DeviceMotionEvent
  })

  it('tracks deviceorientation tilt and devicemotion shake impulses without allocations', () => {
    const { result, unmount } = renderHook(() => useMarbleTiltSensor(true))

    expect(result.current.current).toEqual({
      accelX: 0,
      accelZ: 0,
      shakeImpulseY: 0,
    })

    act(() => {
      const oriEvent = new Event('deviceorientation') as Event & { beta: number; gamma: number }
      oriEvent.beta = 40
      oriEvent.gamma = 25
      window.dispatchEvent(oriEvent)
    })

    expect(result.current.current.accelX).toBeGreaterThan(2.5)
    expect(result.current.current.accelZ).toBe(0)

    act(() => {
      const oriTiltFwd = new Event('deviceorientation') as Event & { beta: number; gamma: number }
      oriTiltFwd.beta = 65
      oriTiltFwd.gamma = 0
      window.dispatchEvent(oriTiltFwd)
    })

    expect(result.current.current.accelZ).toBeGreaterThan(2.5)

    act(() => {
      const motionEvent = new Event('devicemotion') as Event & {
        acceleration: { x: number; y: number; z: number }
      }
      motionEvent.acceleration = { x: 10, y: 12, z: 5 }
      window.dispatchEvent(motionEvent)
    })

    expect(result.current.current.shakeImpulseY).toBeGreaterThan(0.5)

    unmount()
    expect(result.current.current).toEqual({
      accelX: 0,
      accelZ: 0,
      shakeImpulseY: 0,
    })
  })
})
