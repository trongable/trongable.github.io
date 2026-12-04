import { describe, it, expect } from 'vitest'
import {
  ABOUT_SOCIAL_LINKS,
  DCHC_LINK,
  buildBioParagraphs,
  computeBioStats,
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
    expect(p1).toContain('20 years total and 12 years by trade')

    const dchcSegment = paragraphs[1].find((s) => s.href === DCHC_LINK.url)
    expect(dchcSegment).toEqual({
      text: 'dc-hardcore.com',
      href: 'https://dc-hardcore.com',
    })

    const p3 = paragraphs[2].map((s) => s.text).join('')
    expect(p3).toContain('professionally building usable software')
    expect(p3).toContain('serving as a personal archive')
  })

  it('provides all 3 required social links', () => {
    expect(ABOUT_SOCIAL_LINKS.map((l) => l.url)).toEqual([
      'https://github.com/trongable',
      'https://www.linkedin.com/in/trong-nguyen-77b60544/',
      'https://www.instagram.com/trongable/',
    ])
  })
})
