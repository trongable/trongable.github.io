/**
 * Pure text-wrapping and UV-rectangle projection helpers for `bioCanvasTexture`.
 */
import type { BioParagraphSegment } from '@/features/about/data/aboutData'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export interface PositionedWord {
  text: string
  x: number
  y: number
  width: number
  isLink: boolean
}

export interface LineEntry {
  words: PositionedWord[]
  y: number
}

export function wrapBioParagraphs(
  measureTextWidth: (text: string) => number,
  paragraphs: BioParagraphSegment[][],
  canvasWidth: number,
  maxLineWidth: number,
  lineHeight: number,
  paragraphGap: number
): { lines: LineEntry[]; cursorY: number } {
  const lines: LineEntry[] = []
  let cursorY = 0

  paragraphs.forEach((segments, pIdx) => {
    const tokens: { text: string; isLink: boolean }[] = []
    segments.forEach((seg) => {
      const isLink = Boolean(seg.href)
      if (isLink) {
        tokens.push({ text: seg.text, isLink: true })
      } else {
        const parts = seg.text.split(/(\s+)/)
        for (const part of parts) {
          if (part.length > 0) {
            tokens.push({ text: part, isLink: false })
          }
        }
      }
    })

    let currentLine: { text: string; width: number; isLink: boolean }[] = []
    let currentWidth = 0

    const flushLine = () => {
      while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
        const popped = currentLine.pop()!
        currentWidth -= popped.width
      }
      if (currentLine.length > 0) {
        let x = (canvasWidth - currentWidth) * 0.5
        const positioned: PositionedWord[] = currentLine.map((w) => {
          const entry: PositionedWord = {
            text: w.text,
            x,
            y: cursorY,
            width: w.width,
            isLink: w.isLink,
          }
          x += w.width
          return entry
        })
        lines.push({ words: positioned, y: cursorY })
        cursorY += lineHeight
      }
      currentLine = []
      currentWidth = 0
    }

    for (const tok of tokens) {
      const isSpace = /^\s+$/.test(tok.text)
      if (isSpace && currentLine.length === 0) continue

      const w = measureTextWidth(tok.text)
      if (!isSpace && currentLine.length > 0 && currentWidth + w > maxLineWidth) {
        flushLine()
      }
      if (isSpace && currentLine.length === 0) continue
      currentLine.push({ text: tok.text, width: w, isLink: tok.isLink })
      currentWidth += w
    }
    flushLine()

    if (pIdx < paragraphs.length - 1) {
      cursorY += paragraphGap
    }
  })

  return { lines, cursorY }
}

export function pixelRectToUvRect(
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  width: number,
  height: number
): [number, number, number, number] {
  return [
    clamp(minX / width, 0, 1),
    clamp(1 - maxY / height, 0, 1),
    clamp(maxX / width, 0, 1),
    clamp(1 - minY / height, 0, 1),
  ]
}
