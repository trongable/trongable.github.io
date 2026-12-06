import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import * as THREE from 'three'
import { MeshFloor, FloorCursorState } from '@/features/marbles/scene/MeshFloor'
import { DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { THEME_PALETTES } from '@/context/ThemeContext'
import { clearFrameRegistry, runFrames } from '@/testUtils/r3fTestUtils'

describe('MeshFloor Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('scales grid & subdivided backing lens strength by floorGravityWellStrength and syncs cursor intensity', () => {
    const cursorRef: { current: FloorCursorState } = {
      current: { x: 0.4, z: 1.1, active: true },
    }
    const params = {
      ...DEFAULT_MARBLES_PARAMS,
      floorLensMode: 'concave' as const,
      floorLensStrength: 0.6,
      floorGravityWellStrength: 9.0, // 2x default -> 1.2 effective strength
    }

    const createSpy = vi.spyOn(THREE, 'ShaderMaterial')
    try {
      render(
        <MeshFloor
          theme={THEME_PALETTES.yellow}
          floorCursorRef={cursorRef}
          params={params}
        />
      )

      expect(screen.getByTestId('marbles-mesh-floor')).toBeInTheDocument()

      act(() => {
        runFrames(35, 0.03)
      })

      const createdMats = createSpy.mock.results
        .map((r) => r.value as THREE.ShaderMaterial)
        .filter((m) => m?.uniforms?.uLensStrength)
      expect(createdMats).toHaveLength(2)

      expect(cursorRef.current.intensity).toBeGreaterThan(0.95)
      createdMats.forEach((mat) => {
        expect(mat.uniforms.uLensStrength.value).toBeCloseTo(1.2, 5)
        expect(mat.uniforms.uLensSign.value).toBe(-1)
        expect(mat.uniforms.uCursorActive.value as number).toBeGreaterThan(0.95)
        const xz = mat.uniforms.uCursorXZ.value as THREE.Vector2
        expect(xz.x).toBeCloseTo(0.4, 5)
        expect(xz.y).toBeCloseTo(1.1, 5)
      })
    } finally {
      createSpy.mockRestore()
    }
  })

  it('disposes grid/backing geometries and both shader materials on unmount', () => {
    const geoDisposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose')
    const matDisposeSpy = vi.spyOn(THREE.Material.prototype, 'dispose')

    try {
      const { unmount } = render(<MeshFloor theme={THEME_PALETTES.pink} />)
      geoDisposeSpy.mockClear()
      matDisposeSpy.mockClear()
      unmount()

      expect(geoDisposeSpy.mock.calls.length).toBeGreaterThanOrEqual(2)
      expect(matDisposeSpy.mock.calls.length).toBeGreaterThanOrEqual(2)
    } finally {
      geoDisposeSpy.mockRestore()
      matDisposeSpy.mockRestore()
    }
  })
})
