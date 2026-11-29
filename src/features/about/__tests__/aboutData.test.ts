import { describe, it, expect } from 'vitest'
import {
  ABOUT_MARBLE_SPECS,
  ABOUT_SOCIAL_LINKS,
  DCHC_LINK,
  buildBioParagraphs,
  computeBioStats,
  randomizeMarbleSpecs,
} from '../data/aboutData'

describe('aboutData', () => {
  it('computes programming years from 2006 and professional years from 2014', () => {
    expect(computeBioStats(new Date('2026-11-28T12:00:00Z'))).toEqual({
      totalYears: 20,
      proYears: 12,
    })

    expect(computeBioStats(new Date('2030-05-01T12:00:00Z'))).toEqual({
      totalYears: 24,
      proYears: 16,
    })
  })

  it('builds the three bio paragraphs with computed years and dc-hardcore.com hyperlink', () => {
    const paragraphs = buildBioParagraphs(new Date('2026-11-28T12:00:00Z'))
    expect(paragraphs).toHaveLength(3)

    const p1 = paragraphs[0].map((s) => s.text).join('')
    expect(p1).toContain('20 years total, 12 by trade')

    const dchcSegment = paragraphs[1].find((s) => s.href === DCHC_LINK.url)
    expect(dchcSegment).toEqual({
      text: 'dc-hardcore.com',
      href: 'https://dc-hardcore.com',
    })

    const p3 = paragraphs[2].map((s) => s.text).join('')
    expect(p3).toContain('professionally building usable software')
    expect(p3).toContain("excepted from the archive as to avoid plastering their faces on the public internet.")
  })

  it('provides all 3 required social links and 7 varied-size marble specs', () => {
    expect(ABOUT_SOCIAL_LINKS.map((l) => l.url)).toEqual([
      'https://www.linkedin.com/in/trong-nguyen-77b60544/',
      'https://www.instagram.com/trongable/',
      'https://github.com/trongable',
    ])

    expect(ABOUT_MARBLE_SPECS).toHaveLength(7)
    const radii = new Set(ABOUT_MARBLE_SPECS.map((m) => m.radius))
    expect(radii.size).toBe(7)
    ABOUT_MARBLE_SPECS.forEach((m) => {
      expect(m.imageUrl).toMatch(/^\/images\/about\/marble-0[1-7]\.webp$/)
    })
  })

  it('randomizes marble order, sizes, and initial arrangement while preserving all 7 unique images', () => {
    let seed = 42
    const deterministicRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const randomized = randomizeMarbleSpecs(ABOUT_MARBLE_SPECS, deterministicRng)
    expect(randomized).toHaveLength(7)

    const urls = new Set(randomized.map((m) => m.imageUrl))
    expect(urls.size).toBe(7)
    expect(randomized.map((m) => m.imageUrl)).not.toEqual(
      ABOUT_MARBLE_SPECS.map((m) => m.imageUrl)
    )

    // Radii stay within reasonable marble bounds and drop heights stay staggered
    randomized.forEach((m, idx) => {
      expect(m.radius).toBeGreaterThanOrEqual(0.18)
      expect(m.radius).toBeLessThanOrEqual(0.42)
      if (idx > 0) {
        expect(m.spawnY).toBeGreaterThan(randomized[idx - 1].spawnY)
      }
    })
  })
})
