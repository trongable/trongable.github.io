import * as THREE from 'three'
import {
  ABOUT_SOCIAL_LINKS,
  BioParagraphSegment,
  SocialLinkSpec,
} from '@/features/about/data/aboutData'

export interface SocialUvRegion {
  id: SocialLinkSpec['id']
  url: string
  uvRect: [number, number, number, number]
}

export interface BioTextureLayout {
  texture: THREE.CanvasTexture | null
  linkUvRect: [number, number, number, number]
  contentUvRect: [number, number, number, number]
  socialRegions: SocialUvRegion[]
  aspect: number
}

interface PositionedWord {
  text: string
  x: number
  y: number
  width: number
  isLink: boolean
}

interface LineEntry {
  words: PositionedWord[]
  y: number
}

export type BioLayoutMode = 'desktop' | 'mobile-portrait' | 'mobile-landscape'

export interface LayoutMetrics {
  baseWidth: number
  baseHeight: number
  targetWidth: number
  fontSize: number
  horizontalPad: number
  iconSize: number
  iconRowGap: number
  iconSpacing: number
}

export const LAYOUT_METRICS: Record<BioLayoutMode, LayoutMetrics> = {
  desktop: {
    baseWidth: 1600,
    baseHeight: 1080,
    targetWidth: 2880,
    fontSize: 36,
    horizontalPad: 72,
    iconSize: 82,
    iconRowGap: 84,
    iconSpacing: 195,
  },
  'mobile-portrait': {
    baseWidth: 1080,
    baseHeight: 1420,
    targetWidth: 2160,
    fontSize: 47,
    horizontalPad: 32,
    iconSize: 106,
    iconRowGap: 92,
    iconSpacing: 235,
  },
  'mobile-landscape': {
    baseWidth: 1860,
    baseHeight: 820,
    targetWidth: 2880,
    fontSize: 44,
    horizontalPad: 36,
    iconSize: 84,
    iconRowGap: 68,
    iconSpacing: 210,
  },
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawSocialGlyphAt(
  ctx: CanvasRenderingContext2D,
  id: SocialLinkSpec['id'],
  centerX: number,
  centerY: number,
  iconSize: number
): void {
  ctx.save()
  ctx.translate(centerX - iconSize * 0.5, centerY - iconSize * 0.5)
  ctx.scale(iconSize / 24, iconSize / 24)
  ctx.strokeStyle = '#ffffff'
  ctx.fillStyle = '#ffffff'
  ctx.lineWidth = 1.65
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (id === 'linkedin') {
    drawRoundedRectPath(ctx, 3.5, 3.5, 17, 17, 3.5)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(8.2, 8.3, 0.9, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(8.2, 11.2)
    ctx.lineTo(8.2, 16.5)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(11.6, 16.5)
    ctx.lineTo(11.6, 12.6)
    ctx.quadraticCurveTo(13.7, 10.2, 15.8, 12.8)
    ctx.lineTo(15.8, 16.5)
    ctx.stroke()
  } else if (id === 'instagram') {
    drawRoundedRectPath(ctx, 3.5, 3.5, 17, 17, 4.8)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(12, 12, 3.85, 0, Math.PI * 2)
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(17.1, 6.9, 0.9, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.moveTo(9, 19)
    ctx.quadraticCurveTo(4.2, 20.1, 2.2, 16.2)
    ctx.moveTo(15, 21.5)
    ctx.lineTo(15, 17.6)
    ctx.quadraticCurveTo(15.0, 16.6, 14.6, 16.1)
    ctx.quadraticCurveTo(19.8, 15.4, 20.8, 10.6)
    ctx.quadraticCurveTo(21.1, 8.0, 19.6, 6.0)
    ctx.quadraticCurveTo(20.1, 4.4, 19.5, 2.7)
    ctx.quadraticCurveTo(18.0, 2.5, 16.0, 4.0)
    ctx.quadraticCurveTo(12.5, 3.2, 9.0, 4.0)
    ctx.quadraticCurveTo(7.0, 2.5, 5.5, 2.7)
    ctx.quadraticCurveTo(4.9, 4.4, 5.4, 6.0)
    ctx.quadraticCurveTo(3.9, 8.0, 4.2, 10.6)
    ctx.quadraticCurveTo(5.2, 15.4, 10.2, 16.1)
    ctx.quadraticCurveTo(9.8, 16.6, 9.8, 17.6)
    ctx.lineTo(9.8, 21.5)
    ctx.stroke()
  }

  ctx.restore()
}

function wrapBioParagraphs(
  ctx: CanvasRenderingContext2D,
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

      const w = ctx.measureText(tok.text).width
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

function pixelRectToUvRect(
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  width: number,
  height: number
): [number, number, number, number] {
  return [
    THREE.MathUtils.clamp(minX / width, 0, 1),
    THREE.MathUtils.clamp(1 - maxY / height, 0, 1),
    THREE.MathUtils.clamp(maxX / width, 0, 1),
    THREE.MathUtils.clamp(1 - minY / height, 0, 1),
  ]
}

/**
 * Renders both the multi-paragraph bio AND the 3 social icons onto a single supersampled
 * transparent CanvasTexture in `NoColorSpace` so the gravitational swell vertex shader
 * deforms text and icons uniformly on the same plane.
 */
export function buildBioCanvasTexture(
  paragraphs: BioParagraphSegment[][],
  layoutMode: BioLayoutMode = 'desktop',
  maxTextureSize: number = 4096
): BioTextureLayout {
  const m = LAYOUT_METRICS[layoutMode]
  const width = Math.min(m.targetWidth, Math.max(m.baseWidth, maxTextureSize))
  const scale = width / m.baseWidth
  const height = Math.round(m.baseHeight * scale)
  const aspect = width / height
  const fallbackRect: [number, number, number, number] = [0, 0, 0, 0]
  const fallbackSocials: SocialUvRegion[] = ABOUT_SOCIAL_LINKS.map((link) => ({
    id: link.id,
    url: link.url,
    uvRect: fallbackRect,
  }))

  if (typeof document === 'undefined') {
    return {
      texture: null,
      linkUvRect: fallbackRect,
      contentUvRect: fallbackRect,
      socialRegions: fallbackSocials,
      aspect,
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return {
      texture: null,
      linkUvRect: fallbackRect,
      contentUvRect: fallbackRect,
      socialRegions: fallbackSocials,
      aspect,
    }
  }

  ctx.clearRect(0, 0, width, height)

  const fontSize = Math.round(m.fontSize * scale)
  const lineHeight = Math.round(fontSize * 1.42)
  const paragraphGap = Math.round(fontSize * 0.78)
  const horizontalPad = Math.round(m.horizontalPad * scale)
  const maxLineWidth = width - horizontalPad * 2

  ctx.font = `italic 400 ${fontSize}px "Newsreader", Georgia, Cambria, "Times New Roman", Times, serif`
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  const { lines, cursorY } = wrapBioParagraphs(
    ctx,
    paragraphs,
    width,
    maxLineWidth,
    lineHeight,
    paragraphGap
  )

  // Reserve room for the coplanar social icon row beneath the last line of text
  const iconSize = Math.round(m.iconSize * scale)
  const iconRowGap = Math.round(m.iconRowGap * scale)
  const iconCenterOffsetFromLine0 = cursorY - lineHeight + iconRowGap + iconSize * 0.5
  const totalBlockHeight = Math.max(lineHeight, iconCenterOffsetFromLine0 + iconSize * 0.5)
  const topOffset = Math.round((height - totalBlockHeight) * 0.5)

  let linkMinX = Infinity
  let linkMaxX = -Infinity
  let linkMinY = Infinity
  let linkMaxY = -Infinity

  let contentMinX = Infinity
  let contentMaxX = -Infinity
  let contentMinY = Infinity
  let contentMaxY = -Infinity

  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = Math.max(2, 2.2 * scale)

  for (const line of lines) {
    const baselineY = topOffset + line.y
    for (const word of line.words) {
      ctx.fillText(word.text, word.x, baselineY)

      contentMinX = Math.min(contentMinX, word.x)
      contentMaxX = Math.max(contentMaxX, word.x + word.width)
      contentMinY = Math.min(contentMinY, baselineY - fontSize * 0.9)
      contentMaxY = Math.max(contentMaxY, baselineY + fontSize * 0.3)

      if (word.isLink) {
        const underlineY = baselineY + Math.round(7 * scale)
        ctx.beginPath()
        ctx.moveTo(word.x, underlineY)
        ctx.lineTo(word.x + word.width, underlineY)
        ctx.stroke()

        const pad = Math.round(8 * scale)
        linkMinX = Math.min(linkMinX, word.x - pad)
        linkMaxX = Math.max(linkMaxX, word.x + word.width + pad)
        linkMinY = Math.min(linkMinY, baselineY - fontSize - Math.round(4 * scale))
        linkMaxY = Math.max(linkMaxY, baselineY + Math.round(14 * scale))
      }
    }
  }

  // Draw social icons onto the same canvas directly below the bio text
  const iconCenterY = topOffset + iconCenterOffsetFromLine0
  const iconSpacing = Math.round(m.iconSpacing * scale)
  const iconHitPad = Math.round(18 * scale)

  const socialRegions: SocialUvRegion[] = ABOUT_SOCIAL_LINKS.map((link, idx) => {
    const centerX = width * 0.5 + (idx - (ABOUT_SOCIAL_LINKS.length - 1) * 0.5) * iconSpacing
    drawSocialGlyphAt(ctx, link.id, centerX, iconCenterY, iconSize)

    contentMinX = Math.min(contentMinX, centerX - iconSize * 0.5)
    contentMaxX = Math.max(contentMaxX, centerX + iconSize * 0.5)
    contentMinY = Math.min(contentMinY, iconCenterY - iconSize * 0.5)
    contentMaxY = Math.max(contentMaxY, iconCenterY + iconSize * 0.5)

    const halfBox = iconSize * 0.5 + iconHitPad
    return {
      id: link.id,
      url: link.url,
      uvRect: pixelRectToUvRect(
        centerX - halfBox,
        iconCenterY - halfBox,
        centerX + halfBox,
        iconCenterY + halfBox,
        width,
        height
      ),
    }
  })

  const linkUvRect = Number.isFinite(linkMinX)
    ? pixelRectToUvRect(linkMinX, linkMinY, linkMaxX, linkMaxY, width, height)
    : fallbackRect

  const contentUvRect = Number.isFinite(contentMinX)
    ? pixelRectToUvRect(contentMinX, contentMinY, contentMaxX, contentMaxY, width, height)
    : fallbackRect

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true

  return { texture, linkUvRect, contentUvRect, socialRegions, aspect }
}
