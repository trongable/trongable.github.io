import { describe, it, expect } from 'vitest'
import { getElevationDefaults, parseInitialCameraAngles } from '@/pages/home/homeCameraMath'
import {
  DEFAULT_ELEVATED_DIST,
  DEFAULT_ELEVATED_PITCH,
  DEFAULT_EYE_LEVEL_DIST,
} from '@/features/scene/cameraMath'

describe('homeCameraMath', () => {
  it('returns elevated vs eye-level camera defaults', () => {
    expect(getElevationDefaults('elevated')).toEqual({
      pitch: DEFAULT_ELEVATED_PITCH,
      distance: DEFAULT_ELEVATED_DIST,
    })
    expect(getElevationDefaults('eye-level')).toEqual({
      pitch: 0,
      distance: DEFAULT_EYE_LEVEL_DIST,
    })
  })

  it('parses yaw, pitch, and zoom query parameters with safe NaN fallback', () => {
    expect(
      parseInitialCameraAngles('elevated', {
        yaw: '-45',
        pitch: '12.5',
        zoom: '9.25',
      })
    ).toEqual({ yaw: -45, pitch: 12.5, distance: 9.25 })

    expect(
      parseInitialCameraAngles('eye-level', {
        yaw: 'bad',
        distance: '7.5',
      })
    ).toEqual({ yaw: 0, pitch: 0, distance: 7.5 })

    expect(
      parseInitialCameraAngles('elevated', {
        dist_zoom: '4.2',
      })
    ).toEqual({ yaw: 0, pitch: DEFAULT_ELEVATED_PITCH, distance: 4.2 })
  })
})
