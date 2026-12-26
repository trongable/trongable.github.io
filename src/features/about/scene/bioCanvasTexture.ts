import * as THREE from 'three'
import { ABOUT_SOCIAL_LINKS, BioParagraphSegment } from '@/features/about/data/aboutData'
import {
  BioLayoutMode,
  BioTextureLayout,
  LAYOUT_METRICS,
  SocialUvRegion,
} from '@/features/about/data/bioLayoutMetrics'
import { drawSocialGlyphAt } from '@/features/about/scene/bioSocialGlyphs'
import { pixelRectToUvRect, wrapBioParagraphs } from '@/features/about/scene/bioTextLayout'
import { createCanvas2DTexture } from '@/utils/webglUtils'

function createEmptyBioLayout(
  fallbackRect: [number, number, number, number],
  fallbackSocials: SocialUvRegion[]
): BioTextureLayout {
  return {
    texture: null,
    linkUvRect: fallbackRect,
    contentUvRect: fallbackRect,
    socialRegions: fallbackSocials,
  }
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
  const fallbackRect: [number, number, number, number] = [0, 0, 0, 0]
  const fallbackSocials: SocialUvRegion[] = ABOUT_SOCIAL_LINKS.map((link) => ({
    id: link.id,
    url: link.url,
    uvRect: fallbackRect,
  }))

  let linkUvRect: [number, number, number, number] = fallbackRect
  let contentUvRect: [number, number, number, number] = fallbackRect
  let socialRegions: SocialUvRegion[] = fallbackSocials

  const texture = createCanvas2DTexture(
    width,
    height,
    (ctx) => {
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
    (text) => ctx.measureText(text).width,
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

  socialRegions = ABOUT_SOCIAL_LINKS.map((link, idx) => {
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

      linkUvRect = Number.isFinite(linkMinX)
        ? pixelRectToUvRect(linkMinX, linkMinY, linkMaxX, linkMaxY, width, height)
        : fallbackRect

      contentUvRect = Number.isFinite(contentMinX)
        ? pixelRectToUvRect(contentMinX, contentMinY, contentMaxX, contentMaxY, width, height)
        : fallbackRect
    },
    {
      colorSpace: THREE.NoColorSpace,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    }
  )

  if (!texture) {
    return createEmptyBioLayout(fallbackRect, fallbackSocials)
  }

  return { texture, linkUvRect, contentUvRect, socialRegions }
}
