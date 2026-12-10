import { describe, it, expect } from 'vitest'
import {
  buildSkyExcludeClipPath,
  computeLoadProgress,
  generateBlockyShape,
  generateRandomFrame,
  pickGlitchImage,
  pickLoadCurve,
} from '@/features/effects/glitchGenerators'

describe('glitchGenerators', () => {
  it('clamps stepped load curve to 1.0 at full elapsed duration', () => {
    expect(computeLoadProgress(0, 1000, 'stepped')).toBe(0)
    expect(computeLoadProgress(1000, 1000, 'stepped')).toBe(1.0)
    expect(computeLoadProgress(1500, 1000, 'stepped')).toBe(1.0)
    expect(computeLoadProgress(500, 1000, 'linear')).toBe(0.5)
    expect(computeLoadProgress(500, 1000, 'surge')).toBeGreaterThan(0.5)
    expect(computeLoadProgress(500, 1000, 'creep')).toBeLessThan(0.5)
  })

  it('builds clamped evenodd orthogonal sky exclusion clipPaths', () => {
    expect(buildSkyExcludeClipPath(null)).toBeUndefined()
    const path = buildSkyExcludeClipPath({ top: 10, left: 20, right: 80, bottom: 90 })
    expect(path).toContain('polygon(evenodd,')
    expect(path).toContain('20% 10%')
    expect(path).toContain('80% 90%')
  })

  it('generates orthogonal frames/shapes without rotational transforms', () => {
    const frame = generateRandomFrame(0.8, '#e2f872')
    expect(frame.blocks.length).toBeGreaterThanOrEqual(6)
    expect(frame.slices.length).toBeGreaterThanOrEqual(2)
    frame.blocks.forEach((b) => {
      expect(b.transform).toMatch(/^translateX\(-?\d+px\)$/)
    })

    const shape = generateBlockyShape()
    expect(shape.width).toMatch(/%$/)
    expect(shape.height).toMatch(/%$/)
    expect(['surge', 'creep', 'stepped', 'linear']).toContain(pickLoadCurve())
    expect(pickGlitchImage([], 1)).toBeNull()
    expect(pickGlitchImage(['/a.jpg'], 1)).toBe('/a.jpg')
  })
})
