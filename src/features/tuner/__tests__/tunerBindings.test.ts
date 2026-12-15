import { describe, it, expect } from 'vitest'
import { deriveTunerPalette, getNextGeometryMode } from '@/features/tuner/useTunerBindings'
import {
  DEFAULT_CAMERA_ANGLES,
  updateCameraOrbitAngle,
  applyCameraOrbitPreset,
  formatSignedDegrees,
  CAMERA_ORBIT_PRESETS,
} from '@/features/tuner/cameraOrbitPresets'

describe('tunerBindings & cameraOrbitPresets', () => {
  it('derives normalized custom hex palette with contrast ratio', () => {
    const res = deriveTunerPalette('#39ff14', '#ffffff', '#00ff00')
    expect(res.activePrimaryHex).toBe('#39ff14')
    expect(res.autoHighlightHex).toBe('#00ff00')
    expect(res.contrastRatio).toBeGreaterThan(1)
  })

  it('falls back to currentThemePrimary and computes highlight when input is invalid or highlight omitted', () => {
    const res = deriveTunerPalette('not-hex', '#e2f872')
    expect(res.activePrimaryHex).toBe('#e2f872')
    expect(res.autoHighlightHex).toMatch(/^#[0-9a-f]{6}$/i)
    expect(res.contrastRatio).toBeGreaterThan(1)

    const fallback = deriveTunerPalette('')
    expect(fallback.activePrimaryHex).toBe('#e2f872')
  })

  it('cycles geometry modes wrapping from last back to first', () => {
    expect(getNextGeometryMode('halo')).toBe('trefoil')
    expect(getNextGeometryMode('helix')).toBe('halo')
  })

  it('updates camera orbit angles from defaults when current is undefined', () => {
    const updated = updateCameraOrbitAngle(undefined, { yaw: 45 })
    expect(updated).toEqual({
      yaw: 45,
      pitch: DEFAULT_CAMERA_ANGLES.pitch,
      distance: DEFAULT_CAMERA_ANGLES.distance,
    })

    const merged = updateCameraOrbitAngle({ yaw: 10, pitch: 20, distance: 7.5 }, { pitch: 35 })
    expect(merged).toEqual({ yaw: 10, pitch: 35, distance: 7.5 })
  })

  it('applies camera orbit presets preserving distance', () => {
    const sidePreset = CAMERA_ORBIT_PRESETS[1]
    const next = applyCameraOrbitPreset({ yaw: 15, pitch: 40, distance: 8.2 }, sidePreset)
    expect(next).toEqual({ yaw: 90, pitch: 0, distance: 8.2 })
  })

  it('formats signed degree labels with fallback', () => {
    expect(formatSignedDegrees(undefined, '0°')).toBe('0°')
    expect(formatSignedDegrees(45.4, '0°')).toBe('+45°')
    expect(formatSignedDegrees(-12.2, '0°')).toBe('-12°')
    expect(formatSignedDegrees(0, '0°')).toBe('0°')
  })
})
