import { describe, it, expect, vi, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import * as THREE from 'three'
import {
  STUDIO_FLOOR_Y,
  StudioShadowStage,
  buildFloorShadowGeometry,
  createLandscapeGradientTexture,
} from '@/features/angel/scene/StudioShadowStage'

describe('StudioShadowStage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('builds a flat floor-only shadow plane with +Y normals beneath stage enclosures', () => {
    const floor = buildFloorShadowGeometry()
    const positions = floor.getAttribute('position') as THREE.BufferAttribute
    const normals = floor.getAttribute('normal') as THREE.BufferAttribute

    expect(positions.count).toBe(4)
    for (let i = 0; i < positions.count; i++) {
      expect(positions.getY(i)).toBeCloseTo(STUDIO_FLOOR_Y, 4)
      expect(normals.getY(i)).toBeCloseTo(1, 3)
      expect(Math.abs(normals.getZ(i))).toBeLessThan(0.01)
    }
    floor.dispose()
  })

  it('creates a 3-stop sRGB CanvasTexture gradient when 2D context is available', () => {
    const addColorStop = vi.fn()
    const fillRect = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      createLinearGradient: () => ({ addColorStop }),
      fillRect,
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D)

    const tex = createLandscapeGradientTexture(['#aabbcc', '#ddeeff', '#112233'])
    expect(tex).not.toBeNull()
    expect(addColorStop).toHaveBeenCalledWith(0, '#aabbcc')
    expect(addColorStop).toHaveBeenCalledWith(0.52, '#ddeeff')
    expect(addColorStop).toHaveBeenCalledWith(1, '#112233')
    expect(tex?.colorSpace).toBe(THREE.SRGBColorSpace)
    tex?.dispose()
  })

  it('disposes floor geometry and gradient texture on unmount', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
      fillStyle: '',
    } as unknown as CanvasRenderingContext2D)

    const geoDisposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose')
    const texDisposeSpy = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose')

    const { unmount } = render(
      <StudioShadowStage
        backgroundGradient={['#d3e8f8', '#f7dfe9', '#fbf0dc']}
        backdropMode="pastel"
      />
    )

    unmount()
    expect(geoDisposeSpy).toHaveBeenCalled()
    expect(texDisposeSpy).toHaveBeenCalled()
  })
})
