import { describe, it, expect } from 'vitest'
import {
  computeBioExcludeRect,
  findBioHoverTarget,
  hasBioExcludeRectChanged,
  isUvInRect,
  resolveBioPlaneLayout,
} from '@/features/about/scene/bioBoundsMath'

describe('bioBoundsMath', () => {
  it('resolves desktop, mobile-portrait, and mobile-landscape bio plane layouts', () => {
    expect(resolveBioPlaneLayout(1280, 800).layoutMode).toBe('desktop')
    expect(resolveBioPlaneLayout(390, 844).layoutMode).toBe('mobile-portrait')
    expect(resolveBioPlaneLayout(844, 390).layoutMode).toBe('mobile-landscape')
  })

  it('detects UV inclusion and prioritizes DCHC link over social links', () => {
    expect(isUvInRect(0.5, 0.5, [0.2, 0.2, 0.8, 0.8])).toBe(true)
    expect(isUvInRect(0.1, 0.5, [0.2, 0.2, 0.8, 0.8])).toBe(false)

    const socials = [
      { id: 'github' as const, url: 'https://github.com', uvRect: [0.4, 0.1, 0.6, 0.3] as [number, number, number, number] },
    ]
    expect(findBioHoverTarget(0.5, 0.2, [0.45, 0.15, 0.55, 0.25], socials)).toEqual({
      overDchc: true,
      socialIdx: -1,
    })
    expect(findBioHoverTarget(0.42, 0.2, [0.45, 0.15, 0.55, 0.25], socials)).toEqual({
      overDchc: false,
      socialIdx: 0,
    })
  })

  it('projects centered UV bounds into clamped viewport percentages and tracks 0.5% threshold', () => {
    const rect = computeBioExcludeRect([0.2, 0.2, 0.8, 0.8], {
      cssW: 1280,
      cssH: 800,
      fovDeg: 46,
      camX: 0,
      camY: 0,
      camZ: 6.2,
      positionY: 0,
      positionZ: -0.4,
      planeWidth: 5.0,
      planeHeight: 3.4,
    })

    expect(rect.left).toBeGreaterThanOrEqual(0)
    expect(rect.right).toBeLessThanOrEqual(100)
    expect(rect.top).toBeGreaterThanOrEqual(0)
    expect(rect.bottom).toBeLessThanOrEqual(100)
    expect(rect.left).toBeLessThan(rect.right)
    expect(rect.top).toBeLessThan(rect.bottom)

    expect(hasBioExcludeRectChanged(null, rect)).toBe(true)
    expect(hasBioExcludeRectChanged(rect, { ...rect, top: rect.top + 0.1 })).toBe(false)
    expect(hasBioExcludeRectChanged(rect, { ...rect, top: rect.top + 0.6 })).toBe(true)
  })
})
