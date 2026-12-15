import { describe, it, expect } from 'vitest'
import { pixelRectToUvRect, wrapBioParagraphs } from '@/features/about/scene/bioTextLayout'
import type { BioParagraphSegment } from '@/features/about/data/aboutData'

describe('bioTextLayout', () => {
  it('wraps bio paragraphs within maxLineWidth while keeping link segments intact', () => {
    const paragraphs: BioParagraphSegment[][] = [
      [
        { text: 'hello world ' },
        { text: 'dc-hardcore.com', href: 'https://dc-hardcore.com' },
        { text: ' end' },
      ],
      [{ text: 'second paragraph' }],
    ]
    const measure = (t: string) => t.length * 10
    const { lines, cursorY } = wrapBioParagraphs(measure, paragraphs, 400, 160, 40, 20)

    expect(lines.length).toBeGreaterThanOrEqual(3)
    const linkWords = lines.flatMap((l) => l.words).filter((w) => w.isLink)
    expect(linkWords).toHaveLength(1)
    expect(linkWords[0].text).toBe('dc-hardcore.com')
    expect(cursorY).toBe(lines.length * 40 + 20)
  })

  it('converts pixel bounds into bottom-up clamped WebGL UV coordinates', () => {
    expect(pixelRectToUvRect(100, 50, 300, 150, 400, 200)).toEqual([0.25, 0.25, 0.75, 0.75])
    expect(pixelRectToUvRect(-50, -50, 500, 500, 400, 200)).toEqual([0, 0, 1, 1])
  })
})
