import { describe, it, expect } from 'vitest'
import {
  isHomeHaloParam,
  isHomeDistanceParam,
  parseHomeElevationParam,
} from '@/pages/home/homeQueryParams'

describe('homeQueryParams', () => {
  it('recognizes halo and expanded truthy query flags', () => {
    expect(isHomeHaloParam({ halo: 'true' })).toBe(true)
    expect(isHomeHaloParam({ halo: '1' })).toBe(true)
    expect(isHomeHaloParam({ expanded: 'true' })).toBe(true)
    expect(isHomeHaloParam({ expanded: '1' })).toBe(true)
    expect(isHomeHaloParam({ halo: 'false' })).toBe(false)
    expect(isHomeHaloParam({})).toBe(false)
  })

  it('recognizes dist and debugDistance truthy query flags', () => {
    expect(isHomeDistanceParam({ dist: 'true' })).toBe(true)
    expect(isHomeDistanceParam({ dist: '1' })).toBe(true)
    expect(isHomeDistanceParam({ debugDistance: 'true' })).toBe(true)
    expect(isHomeDistanceParam({ debugDistance: '1' })).toBe(true)
    expect(isHomeDistanceParam({ dist: '0' })).toBe(false)
  })

  it('parses valid camera elevation query flags and rejects invalid ones', () => {
    expect(parseHomeElevationParam({ elevation: 'eye-level' })).toBe('eye-level')
    expect(parseHomeElevationParam({ camera: 'elevated' })).toBe('elevated')
    expect(parseHomeElevationParam({ elevation: 'elevated', camera: 'eye-level' })).toBe('elevated')
    expect(parseHomeElevationParam({ camera: 'top-down' })).toBeNull()
    expect(parseHomeElevationParam({})).toBeNull()
  })
})
