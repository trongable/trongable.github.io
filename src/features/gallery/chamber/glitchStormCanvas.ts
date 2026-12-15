/**
 * Pure 2D Canvas glitch rasterization and 3D spherical patch projection helpers
 * for `CerebroGlitchStorm`. Keeps all glitch slices/blocks strictly 90-degree orthogonal.
 */
import * as THREE from 'three'
import { GlitchFrame, GlitchShape } from '@/features/effects/glitchGenerators'

export const STORM_CANVAS_W = 640
export const STORM_CANVAS_H = 360
const CELL_HORIZ_ARC_DEG = 38
const CELL_VERT_ARC_DEG = 24

/**
 * Projects a normalized `PlaneGeometry` grid onto a spherical patch at `(thetaCenter, phiCenter)`
 * at radius `stormRadius`, mutating vertex positions in place.
 */
export function projectSphericalPatch(
  geo: THREE.PlaneGeometry,
  gridU: Float32Array,
  gridV: Float32Array,
  stormRadius: number,
  thetaCenter: number,
  phiCenter: number
): void {
  const pos = geo.attributes.position
  const vertArcRad = THREE.MathUtils.degToRad(CELL_VERT_ARC_DEG)
  const horizArcRad =
    THREE.MathUtils.degToRad(CELL_HORIZ_ARC_DEG) / Math.max(0.35, Math.cos(phiCenter))

  for (let i = 0; i < pos.count; i++) {
    const theta = thetaCenter + gridU[i] * horizArcRad
    const phi = THREE.MathUtils.clamp(phiCenter + gridV[i] * vertArcRad, -1.48, 1.48)
    const cosPhi = Math.cos(phi)
    pos.setXYZ(
      i,
      stormRadius * cosPhi * Math.sin(theta),
      stormRadius * Math.sin(phi),
      -stormRadius * cosPhi * Math.cos(theta)
    )
  }
  pos.needsUpdate = true
  geo.computeBoundingSphere()
}

function applyOrthogonalClipPath(
  ctx: CanvasRenderingContext2D,
  shape: GlitchShape
): { x: number; y: number; w: number; h: number } {
  if (shape.clipPath && shape.clipPath.startsWith('polygon(')) {
    const coords = shape.clipPath
      .slice('polygon('.length, -1)
      .split(',')
      .map((pair) => {
        const [xStr, yStr] = pair.trim().split(/\s+/)
        return {
          x: (parseFloat(xStr) / 100) * STORM_CANVAS_W,
          y: (parseFloat(yStr) / 100) * STORM_CANVAS_H,
        }
      })

    if (coords.length > 0) {
      ctx.beginPath()
      ctx.moveTo(coords[0].x, coords[0].y)
      for (let i = 1; i < coords.length; i++) {
        ctx.lineTo(coords[i].x, coords[i].y)
      }
      ctx.closePath()
      ctx.clip()
    }
    return { x: 0, y: 0, w: STORM_CANVAS_W, h: STORM_CANVAS_H }
  }

  const x = (parseFloat(shape.left) / 100) * STORM_CANVAS_W
  const y = (parseFloat(shape.top) / 100) * STORM_CANVAS_H
  const w = (parseFloat(shape.width) / 100) * STORM_CANVAS_W
  const h = (parseFloat(shape.height) / 100) * STORM_CANVAS_H
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  return { x, y, w, h }
}

/** Creates a 1x3 horizontal CRT scanline repeating pattern. */
export function createScanlinePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined' || typeof ctx.createPattern !== 'function') return null
  const tile = document.createElement('canvas')
  tile.width = 1
  tile.height = 3
  const tctx = tile.getContext('2d')
  if (!tctx) return null
  tctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
  tctx.fillRect(0, 2, 1, 1)
  return ctx.createPattern(tile, 'repeat')
}

/** Creates a 12x12 primary/dark checkerboard pattern for corruption blocks. */
export function createCheckerPattern(
  ctx: CanvasRenderingContext2D,
  primaryColor: string
): CanvasPattern | null {
  if (typeof document === 'undefined' || typeof ctx.createPattern !== 'function') return null
  const tile = document.createElement('canvas')
  tile.width = 12
  tile.height = 12
  const tctx = tile.getContext('2d')
  if (!tctx) return null
  tctx.fillStyle = primaryColor
  tctx.fillRect(0, 0, 6, 6)
  tctx.fillRect(6, 6, 6, 6)
  tctx.fillStyle = '#1c1b22'
  tctx.fillRect(6, 0, 6, 6)
  tctx.fillRect(0, 6, 6, 6)
  return ctx.createPattern(tile, 'repeat')
}

/** Pre-bakes grayscale + high-contrast offscreen memory image to avoid per-frame filter work. */
export function preprocessMemoryImage(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const off = document.createElement('canvas')
  off.width = STORM_CANVAS_W
  off.height = STORM_CANVAS_H
  const octx = off.getContext('2d')
  if (!octx) return null
  octx.filter = 'grayscale(100%) contrast(150%) brightness(75%)'
  octx.drawImage(img, 0, 0, STORM_CANVAS_W, STORM_CANVAS_H)
  return off
}

function resolveBlockFill(
  background: string,
  primaryColor: string,
  checkerPattern: CanvasPattern | null,
  bx: number,
  bw: number
): string | CanvasPattern {
  if (background.startsWith('#')) return background
  if (background.includes('#00f0ff') && background.includes('#ff0055')) {
    return Math.floor(bx + bw) % 2 === 0 ? '#00f0ff' : '#ff0055'
  }
  if (background.includes('#ffffff') && background.includes('#000000')) {
    return Math.floor(bx) % 2 === 0 ? '#ffffff' : '#1c1b22'
  }
  if (background.includes('repeating-conic-gradient') && checkerPattern) {
    return checkerPattern
  }
  return primaryColor
}

/** Rasterizes one orthogonal glitch storm frame onto the patch's 2D canvas. */
export function drawGlitchStormFrame(
  ctx: CanvasRenderingContext2D,
  shape: GlitchShape,
  frame: GlitchFrame,
  primaryColor: string,
  scanlinePattern: CanvasPattern | null,
  checkerPattern: CanvasPattern | null,
  loadedImage: HTMLCanvasElement | HTMLImageElement | null
): void {
  ctx.clearRect(0, 0, STORM_CANVAS_W, STORM_CANVAS_H)
  ctx.save()

  const region = applyOrthogonalClipPath(ctx, shape)

  if (loadedImage) {
    ctx.save()
    ctx.globalAlpha = 0.22 + (Math.abs(frame.screenShiftX) % 5) * 0.03
    ctx.drawImage(loadedImage, 0, 0, STORM_CANVAS_W, STORM_CANVAS_H)
    ctx.restore()
  }

  if (frame.showInversionFlash) {
    ctx.save()
    ctx.globalAlpha = 0.55
    ctx.fillStyle = primaryColor
    ctx.fillRect(region.x, region.y, region.w, region.h)
    ctx.restore()
  }

  for (const slice of frame.slices) {
    const sy = (parseFloat(slice.top) / 100) * STORM_CANVAS_H
    const sh = Math.max(2, (parseFloat(slice.height) / 100) * STORM_CANVAS_H)
    ctx.save()
    ctx.globalAlpha = 0.72
    ctx.fillStyle = slice.background
    ctx.fillRect(0, sy, STORM_CANVAS_W, sh)
    ctx.restore()
  }

  for (const block of frame.blocks) {
    const bx = (parseFloat(block.left) / 100) * STORM_CANVAS_W + frame.screenShiftX * 0.6
    const by = (parseFloat(block.top) / 100) * STORM_CANVAS_H
    const bw = (parseFloat(block.width) / 100) * STORM_CANVAS_W
    const bh = Math.max(2, (parseFloat(block.height) / 100) * STORM_CANVAS_H)
    ctx.save()
    ctx.globalAlpha = block.opacity * 0.85
    ctx.fillStyle = resolveBlockFill(block.background, primaryColor, checkerPattern, bx, bw)
    ctx.fillRect(bx, by, bw, bh)
    ctx.restore()
  }

  if (scanlinePattern) {
    ctx.fillStyle = scanlinePattern
    ctx.fillRect(0, 0, STORM_CANVAS_W, STORM_CANVAS_H)
  }

  ctx.restore()
}

export const STORM_CELL_COUNT = 3

export interface StormCellResources {
  geo: THREE.PlaneGeometry
  gridU: Float32Array
  gridV: Float32Array
  canvas: HTMLCanvasElement | null
  ctx: CanvasRenderingContext2D | null
  texture: THREE.CanvasTexture | null
  scanlinePattern: CanvasPattern | null
  mat: THREE.MeshBasicMaterial
}

/**
 * Allocates the geometry grids, 2D canvases, scanline patterns, WebGL textures, and materials
 * for all cells of `CerebroGlitchStorm`.
 */
export function createStormCells(maxAnisotropy: number): StormCellResources[] {
  return Array.from({ length: STORM_CELL_COUNT }, () => {
    const geo = new THREE.PlaneGeometry(1, 1, 20, 14)
    const pos = geo.attributes.position
    const gridU = new Float32Array(pos.count)
    const gridV = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) {
      gridU[i] = pos.getX(i)
      gridV[i] = pos.getY(i)
    }

    let canvas: HTMLCanvasElement | null = null
    let ctx: CanvasRenderingContext2D | null = null
    let texture: THREE.CanvasTexture | null = null
    let scanlinePattern: CanvasPattern | null = null
    if (typeof document !== 'undefined') {
      canvas = document.createElement('canvas')
      canvas.width = STORM_CANVAS_W
      canvas.height = STORM_CANVAS_H
      ctx = canvas.getContext('2d')
      if (ctx) {
        scanlinePattern = createScanlinePattern(ctx)
      }
      texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.NoColorSpace
      texture.minFilter = THREE.LinearFilter
      texture.magFilter = THREE.LinearFilter
      texture.anisotropy = maxAnisotropy
    }

    const mat = new THREE.MeshBasicMaterial({
      map: texture ?? undefined,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })

    return { geo, gridU, gridV, canvas, ctx, texture, scanlinePattern, mat }
  })
}

/** Explicitly disposes every geometry, material, and texture allocated for the storm cells. */
export function disposeStormCells(cells: StormCellResources[]): void {
  cells.forEach((cell) => {
    cell.geo.dispose()
    cell.mat.dispose()
    cell.texture?.dispose()
  })
}
