import { describe, it, expect } from 'vitest'
import {
  computeLoadProgress,
  generateRandomFrame,
  pickGlitchImage,
  pickLoadCurve,
} from '@/features/effects/glitchGenerators'
import {
  buildSkyExcludeClipPath,
  generateBlockyShape,
} from '@/features/effects/glitchShapeGenerators'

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

  it('guarantees generated polygons remain strictly orthogonal across trials', () => {
    const assertOrthogonalLoop = (pairs: number[][]) => {
      for (let i = 0; i < pairs.length; i++) {
        const next = pairs[(i + 1) % pairs.length]
        const dx = Math.abs(pairs[i][0] - next[0])
        const dy = Math.abs(pairs[i][1] - next[1])
        expect(dx === 0 || dy === 0).toBe(true)
      }
    }

    const assertOrthogonalPolygon = (clip: string | undefined) => {
      if (!clip || !clip.startsWith('polygon(')) return
      const isEvenOdd = clip.startsWith('polygon(evenodd,')
      const body = clip.replace('polygon(', '').replace(')', '').replace(/^evenodd,\s*/, '')
      const pairs = body
        .split(',')
        .map((s) => s.trim().split(' ').map((p) => parseFloat(p.replace('%', ''))))

      if (isEvenOdd) {
        // Outer rectangle (0..4) and inner cutout rectangle (5..9) are two separate closed loops
        assertOrthogonalLoop(pairs.slice(0, 5))
        assertOrthogonalLoop(pairs.slice(5))
      } else {
        assertOrthogonalLoop(pairs)
      }
    }

    for (let trial = 0; trial < 20; trial++) {
      assertOrthogonalPolygon(generateBlockyShape().clipPath)
      assertOrthogonalPolygon(
        generateBlockyShape({ excludeRectPercent: { top: 20, left: 18, right: 82, bottom: 80 } }).clipPath
      )
    }
    assertOrthogonalPolygon(
      buildSkyExcludeClipPath({ top: 20, left: 18, right: 82, bottom: 80 })
    )
  })
})
