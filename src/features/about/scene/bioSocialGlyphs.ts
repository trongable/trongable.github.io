import type { SocialLinkSpec } from '@/features/about/data/aboutData'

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

/**
 * Draws the LinkedIn, Instagram, or GitHub monochrome line glyph centered at `(centerX, centerY)`.
 */
export function drawSocialGlyphAt(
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
