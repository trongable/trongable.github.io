import { describe, it, expect, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useMarbleTiltSensor } from '../hooks/useMarbleTiltSensor'

describe('useMarbleTiltSensor', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete (window as unknown as Record<string, unknown>).DeviceOrientationEvent
    delete (window as unknown as Record<string, unknown>).DeviceMotionEvent
  })

  it('filters small orientation and motion micro-jitter inside deadzones', () => {
    const { result, unmount } = renderHook(() => useMarbleTiltSensor(true))

    act(() => {
      const oriNoise = new Event('deviceorientation') as Event & { beta: number; gamma: number }
      oriNoise.beta = 40
      oriNoise.gamma = 3
      window.dispatchEvent(oriNoise)

      const motionNoise = new Event('devicemotion') as Event & {
        acceleration: { x: number; y: number; z: number }
      }
      motionNoise.acceleration = { x: 4, y: 6, z: 3 }
      window.dispatchEvent(motionNoise)
    })

    expect(result.current.current).toEqual({
      accelX: 0,
      accelZ: 0,
      shakeImpulseY: 0,
    })

    unmount()
  })

  it('tracks deviceorientation tilt and devicemotion shake impulses above threshold', () => {
    const { result, unmount } = renderHook(() => useMarbleTiltSensor(true))

    act(() => {
      const oriEvent = new Event('deviceorientation') as Event & { beta: number; gamma: number }
      oriEvent.beta = 40
      oriEvent.gamma = 35
      window.dispatchEvent(oriEvent)
    })

    expect(result.current.current.accelX).toBeGreaterThan(0.8)
    expect(result.current.current.accelZ).toBe(0)

    act(() => {
      const oriTiltFwd = new Event('deviceorientation') as Event & { beta: number; gamma: number }
      oriTiltFwd.beta = 70
      oriTiltFwd.gamma = 0
      window.dispatchEvent(oriTiltFwd)
    })

    expect(result.current.current.accelZ).toBeGreaterThan(0.8)

    act(() => {
      const motionEvent = new Event('devicemotion') as Event & {
        acceleration: { x: number; y: number; z: number }
      }
      motionEvent.acceleration = { x: 14, y: 14, z: 6 }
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
