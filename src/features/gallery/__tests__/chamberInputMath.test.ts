import { describe, it, expect } from 'vitest'
import {
  accumulatePointerDragRadians,
  accumulateWheelPanRadians,
  resolveChamberDirectionKey,
} from '@/features/gallery/chamber/chamberInputMath'

describe('chamberInputMath', () => {
  it('maps Arrow and WASD keys case-insensitively and ignores unrelated keys', () => {
    expect(resolveChamberDirectionKey('ArrowLeft')).toBe('left')
    expect(resolveChamberDirectionKey('a')).toBe('left')
    expect(resolveChamberDirectionKey('A')).toBe('left')
    expect(resolveChamberDirectionKey('ArrowRight')).toBe('right')
    expect(resolveChamberDirectionKey('d')).toBe('right')
    expect(resolveChamberDirectionKey('D')).toBe('right')
    expect(resolveChamberDirectionKey('ArrowUp')).toBe('up')
    expect(resolveChamberDirectionKey('w')).toBe('up')
    expect(resolveChamberDirectionKey('W')).toBe('up')
    expect(resolveChamberDirectionKey('ArrowDown')).toBe('down')
    expect(resolveChamberDirectionKey('s')).toBe('down')
    expect(resolveChamberDirectionKey('S')).toBe('down')
    expect(resolveChamberDirectionKey('Escape')).toBeNull()
  })

  it('accumulates pointer drag and wheel pan deltas into signed yaw/pitch radians in place', () => {
    const dragOut = { deltaYaw: 0, deltaPitch: 0 }
    accumulatePointerDragRadians(128, 80, 1280, 800, 1.2, dragOut)
    expect(dragOut.deltaYaw).toBeLessThan(0)
    expect(dragOut.deltaPitch).toBeGreaterThan(0)

    const wheelOut = { deltaYaw: 0, deltaPitch: 0 }
    accumulateWheelPanRadians(128, 80, 1280, 800, 1.0, wheelOut)
    expect(wheelOut.deltaYaw).toBeGreaterThan(0)
    expect(wheelOut.deltaPitch).toBeLessThan(0)
  })
})
