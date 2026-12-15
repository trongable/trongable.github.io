import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import {
  usePowerManager,
  getStoredPowerMode,
  resolveCanvasFrameloop,
} from '../usePowerManager'

describe('usePowerManager', () => {
  const originalVisibilityDesc = Object.getOwnPropertyDescriptor(document, 'visibilityState')

  beforeEach(() => {
    window.localStorage.clear()
    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      writable: true,
      configurable: true,
    })
  })

  afterEach(() => {
    if (originalVisibilityDesc) {
      Object.defineProperty(document, 'visibilityState', originalVisibilityDesc)
    } else {
      Reflect.deleteProperty(document, 'visibilityState')
    }
    vi.restoreAllMocks()
  })

  it('reads default power mode as standard with uncapped FPS and Retina DPR', () => {
    expect(getStoredPowerMode()).toBe('standard')
    const { result } = renderHook(() => usePowerManager())
    expect(result.current.powerMode).toBe('standard')
    expect(result.current.targetFps).toBeNull() // Uncapped native refresh
    expect(result.current.targetDpr).toEqual([1, 2])
    expect(result.current.isSleeping).toBe(false)
  })

  it('normalizes legacy auto and uncapped values from localStorage to standard', () => {
    window.localStorage.setItem('trongngyn_power_mode', 'auto')
    expect(getStoredPowerMode()).toBe('standard')

    window.localStorage.setItem('trongngyn_power_mode', 'uncapped')
    expect(getStoredPowerMode()).toBe('standard')

    window.localStorage.setItem('trongngyn_power_mode', 'eco')
    expect(getStoredPowerMode()).toBe('eco')
  })

  it('changes power mode and persists to localStorage with trongngyn_ prefix', () => {
    const { result } = renderHook(() => usePowerManager())

    act(() => {
      result.current.setPowerMode('eco')
    })

    expect(result.current.powerMode).toBe('eco')
    expect(window.localStorage.getItem('trongngyn_power_mode')).toBe('eco')
    expect(result.current.targetDpr).toBe(1.0) // Reduced DPR
    expect(result.current.targetFps).toBeNull() // Uncapped native refresh

    act(() => {
      result.current.setPowerMode('standard')
    })

    expect(result.current.powerMode).toBe('standard')
    expect(window.localStorage.getItem('trongngyn_power_mode')).toBe('standard')
    expect(result.current.targetFps).toBeNull() // Uncapped native refresh
    expect(result.current.targetDpr).toEqual([1, 2])
  })

  it('drops targetFps to 0 and flags isSleeping when document becomes hidden', () => {
    const { result } = renderHook(() => usePowerManager())

    expect(result.current.isSleeping).toBe(false)
    expect(result.current.targetFps).toBeNull()

    act(() => {
      Object.defineProperty(document, 'visibilityState', {
        value: 'hidden',
        writable: true,
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(result.current.isSleeping).toBe(true)
    expect(result.current.targetFps).toBe(0)
    expect(result.current.isDocumentVisible).toBe(false)

    act(() => {
      Object.defineProperty(document, 'visibilityState', {
        value: 'visible',
        writable: true,
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(result.current.isSleeping).toBe(false)
    expect(result.current.targetFps).toBeNull()
    expect(result.current.isDocumentVisible).toBe(true)
  })

  it('keeps standard mode at uncapped FPS and [1, 2] DPR', () => {
    const { result } = renderHook(() => usePowerManager())

    expect(result.current.powerMode).toBe('standard')
    expect(result.current.targetFps).toBeNull() // Uncapped FPS
    expect(result.current.targetDpr).toEqual([1, 2]) // Full Retina DPR
  })

  it('resolves canvas frameloop across sleeping, paused, capped, and uncapped states', () => {
    expect(resolveCanvasFrameloop(true, false, null)).toBe('never')
    expect(resolveCanvasFrameloop(false, true, null)).toBe('demand')
    expect(resolveCanvasFrameloop(false, false, 60)).toBe('demand')
    expect(resolveCanvasFrameloop(false, false, null)).toBe('always')
  })
})
