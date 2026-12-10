import * as THREE from 'three'

/**
 * Clamps WebGL anisotropic filtering to [1..4] with a safe fallback for headless test renderers.
 */
export function getClampedMaxAnisotropy(gl: THREE.WebGLRenderer | undefined): number {
  return Math.min(4, gl?.capabilities?.getMaxAnisotropy?.() ?? 2)
}

export interface Canvas2DTextureOptions {
  colorSpace?: THREE.ColorSpace
  flipY?: boolean
  minFilter?: THREE.MagnificationTextureFilter | THREE.MinificationTextureFilter
  magFilter?: THREE.MagnificationTextureFilter
  anisotropy?: number
}

/**
 * Creates a 2D `<canvas>` texture with SSR/headless guards. Callers own `.dispose()`.
 */
export function createCanvas2DTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void,
  options?: Canvas2DTextureOptions
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  draw(ctx, canvas)

  const texture = new THREE.CanvasTexture(canvas)
  if (options?.colorSpace !== undefined) texture.colorSpace = options.colorSpace
  if (options?.flipY !== undefined) texture.flipY = options.flipY
  if (options?.minFilter !== undefined) texture.minFilter = options.minFilter
  if (options?.magFilter !== undefined) texture.magFilter = options.magFilter
  if (options?.anisotropy !== undefined) texture.anisotropy = options.anisotropy
  texture.needsUpdate = true
  return texture
}

export interface TroikaTextHandle {
  text?: string
  sync?: () => void
  curveRadius?: number
  visible?: boolean
  color?: THREE.Color | string
  fillOpacity?: number
  geometry?: { boundingBox?: { min: { x: number }; max: { x: number } } | null } | null
  _derivedMaterial?: THREE.Material | null
  material?: THREE.Material | null
}
