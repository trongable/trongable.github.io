import * as THREE from 'three'
import type { EyeStyle, MouthStyle } from '@/features/angel/data/angelCatalog'
import { createCanvas2DTexture } from '@/utils/webglUtils'

export interface FaceTextureOptions {
  eyeStyle: EyeStyle
  eyeColor: string
  blushIntensity: number
  blushColor: string
  freckles: boolean
  mouthStyle: MouthStyle
}

const LEFT_EYE_X = 142
const RIGHT_EYE_X = 370
const EYE_Y = 258
const FRECKLE_DOTS: ReadonlyArray<readonly [number, number]> = [
  [104, 326], [122, 332], [112, 342],
  [408, 326], [390, 332], [400, 342],
]

function drawCheekBlush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  blushColor: string,
  blushIntensity: number
): void {
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 68)
  ctx.save()
  ctx.globalAlpha = blushIntensity * 0.50
  grad.addColorStop(0, blushColor)
  grad.addColorStop(1, 'rgba(255, 138, 155, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(cx, cy, 68, 44, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawFreckles(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.fillStyle = 'rgba(130, 72, 48, 0.55)'
  for (const [dx, dy] of FRECKLE_DOTS) {
    ctx.beginPath()
    ctx.arc(dx, dy, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawEyebrows(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.fillStyle = '#804c28'
  ctx.beginPath()
  ctx.moveTo(LEFT_EYE_X - 16, EYE_Y - 78)
  ctx.lineTo(LEFT_EYE_X + 4, EYE_Y - 81)
  ctx.lineTo(LEFT_EYE_X - 4, EYE_Y - 94)
  ctx.closePath()
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(RIGHT_EYE_X - 4, EYE_Y - 81)
  ctx.lineTo(RIGHT_EYE_X + 16, EYE_Y - 78)
  ctx.lineTo(RIGHT_EYE_X + 4, EYE_Y - 94)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawOpenEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  eyeColor: string,
  irisOffsetX: number,
  isStarlight: boolean,
  isLeft: boolean
): void {
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(cx, cy, 56, 46, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = eyeColor
  ctx.beginPath()
  ctx.ellipse(cx + irisOffsetX, cy, 40, 41, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#0c0a0f'
  ctx.beginPath()
  ctx.arc(cx + irisOffsetX, cy + 1, 23, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(cx + irisOffsetX - 12, cy - 14, 10, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx + irisOffsetX + 13, cy + 14, 4.5, 0, Math.PI * 2)
  ctx.fill()

  if (isStarlight) {
    ctx.fillStyle = '#fff9c4'
    ctx.beginPath()
    ctx.arc(cx + irisOffsetX + 11, cy - 11, 5, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = '#161014'
  ctx.lineWidth = 6.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy + 2, 54, Math.PI * 1.09, Math.PI * 1.91)
  ctx.stroke()

  const side = isLeft ? -1 : 1
  ctx.lineWidth = 4.5
  for (let li = 0; li < 4; li++) {
    const a = Math.PI * (isLeft ? 1.13 + li * 0.075 : 1.87 - li * 0.075)
    const x0 = cx + Math.cos(a) * 53
    const y0 = cy + 2 + Math.sin(a) * 53
    const x1 = x0 + side * (13 - li * 1.6)
    const y1 = y0 - (11 + li * 2.2)
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
}

function drawHappyArc(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.strokeStyle = '#23191e'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy + 10, 32, Math.PI * 1.15, Math.PI * 1.85)
  ctx.stroke()
}

function drawMouth(ctx: CanvasRenderingContext2D, mouthStyle: MouthStyle): void {
  ctx.save()
  ctx.strokeStyle = '#d0887c'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  if (mouthStyle === 'smile') {
    ctx.beginPath()
    ctx.moveTo(210, 354)
    ctx.quadraticCurveTo(256, 376, 302, 354)
    ctx.stroke()
  } else if (mouthStyle === 'pout') {
    ctx.beginPath()
    ctx.moveTo(234, 366)
    ctx.quadraticCurveTo(256, 358, 278, 366)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#d47474'
    ctx.beginPath()
    ctx.arc(256, 350, 28, 0, Math.PI)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Draws crisp stylized Angel eyes, eyelashes, brows, blush, freckles, and mouth
 * onto an offscreen canvas and wraps it in a `THREE.CanvasTexture`.
 * Callers must `.dispose()` the returned texture when options change or on unmount.
 */
export function createAngelFaceTexture(opts: FaceTextureOptions): THREE.CanvasTexture | null {
  return createCanvas2DTexture(
    512,
    512,
    (ctx) => {
      ctx.clearRect(0, 0, 512, 512)

      if (opts.blushIntensity > 0.01) {
        drawCheekBlush(ctx, 108, 338, opts.blushColor, opts.blushIntensity)
        drawCheekBlush(ctx, 404, 338, opts.blushColor, opts.blushIntensity)
      }
      if (opts.freckles) {
        drawFreckles(ctx)
      }
      drawEyebrows(ctx)

      if (opts.eyeStyle === 'happy') {
        drawHappyArc(ctx, LEFT_EYE_X, EYE_Y)
        drawHappyArc(ctx, RIGHT_EYE_X, EYE_Y)
      } else if (opts.eyeStyle === 'wink') {
        drawOpenEye(ctx, LEFT_EYE_X, EYE_Y, opts.eyeColor, 0, false, true)
        drawHappyArc(ctx, RIGHT_EYE_X, EYE_Y)
      } else {
        const offset = opts.eyeStyle === 'side-glance' ? 12 : 0
        const star = opts.eyeStyle === 'starlight'
        drawOpenEye(ctx, LEFT_EYE_X, EYE_Y, opts.eyeColor, offset, star, true)
        drawOpenEye(ctx, RIGHT_EYE_X, EYE_Y, opts.eyeColor, offset, star, false)
      }

      drawMouth(ctx, opts.mouthStyle)
    },
    { flipY: false, colorSpace: THREE.SRGBColorSpace }
  )
}
