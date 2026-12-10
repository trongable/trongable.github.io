// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import * as THREE from 'three'
import { getClampedMaxAnisotropy, createCanvas2DTexture } from '@/utils/webglUtils'

describe('webglUtils', () => {
  it('clamps WebGL anisotropy to at most 4 with fallback 2', () => {
    expect(getClampedMaxAnisotropy(undefined)).toBe(2)
    const mockGl = {
      capabilities: { getMaxAnisotropy: () => 16 },
    } as unknown as THREE.WebGLRenderer
    expect(getClampedMaxAnisotropy(mockGl)).toBe(4)
  })

  it('creates a configured CanvasTexture using document 2D canvas', () => {
    const draw = vi.fn((ctx: CanvasRenderingContext2D) => {
      ctx.fillRect(0, 0, 16, 16)
    })
    const tex = createCanvas2DTexture(16, 16, draw, {
      colorSpace: THREE.SRGBColorSpace,
      flipY: false,
      anisotropy: 4,
    })
    expect(draw).toHaveBeenCalledTimes(1)
    expect(tex).toBeInstanceOf(THREE.CanvasTexture)
    expect(tex?.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(tex?.flipY).toBe(false)
    expect(tex?.anisotropy).toBe(4)
    tex?.dispose()
  })
})
