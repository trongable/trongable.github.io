import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import * as THREE from 'three'
import { SkateparkArena } from '@/features/marbles/scene/SkateparkArena'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
import { DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { THEME_PALETTES } from '@/context/ThemeContext'
import { clearFrameRegistry, runFrames } from '@/testUtils/r3fTestUtils'

describe('SkateparkArena Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('batches ramps and non-hub pads into <= 12 draw calls while preserving center hub testids', () => {
    const layout = generateSkateparkLayout(1337)
    const { container } = render(
      <SkateparkArena layout={layout} theme={THEME_PALETTES.yellow} />
    )

    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-north')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-south')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-east')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-west')).toBeInTheDocument()

    // 4 center pads + 2 merged pad batches + 3 ramp solid batches = 9 meshes
    // 1 border/hub + 1 ramp wire + 1 ramp lip = 3 lineSegments
    // Total = 12 draw calls (down from 65 pre-batching)
    const meshCount = container.querySelectorAll('mesh').length
    const lineCount = container.querySelectorAll('linesegments').length
    expect(meshCount + lineCount).toBeLessThanOrEqual(12)
  })

  it('disposes all batched geometries and shared materials on unmount', () => {
    const geoDisposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose')
    const matDisposeSpy = vi.spyOn(THREE.Material.prototype, 'dispose')
    const layout = generateSkateparkLayout(1337)

    try {
      const { unmount } = render(
        <SkateparkArena layout={layout} theme={THEME_PALETTES.pink} />
      )

      act(() => {
        runFrames(30, 0.03)
      })

      geoDisposeSpy.mockClear()
      matDisposeSpy.mockClear()
      unmount()

      expect(geoDisposeSpy.mock.calls.length).toBeGreaterThanOrEqual(9)
      expect(matDisposeSpy.mock.calls.length).toBeGreaterThanOrEqual(8)
    } finally {
      geoDisposeSpy.mockRestore()
      matDisposeSpy.mockRestore()
    }
  })

  it('syncs curved floor lens uniforms across skatepark ramp and pad materials', () => {
    const layout = generateSkateparkLayout(1337)
    const cursorRef = { current: { x: 1.2, z: -2.5, active: true, intensity: 0.8 } }
    const params = {
      ...DEFAULT_MARBLES_PARAMS,
      floorLensMode: 'concave' as const,
      floorLensStrength: 0.75,
      floorGravityWellStrength: 9.0, // 2x default -> 1.5 effective strength
    }

    const createSpy = vi.spyOn(THREE, 'ShaderMaterial')
    try {
      render(
        <SkateparkArena
          layout={layout}
          theme={THEME_PALETTES.yellow}
          floorCursorRef={cursorRef}
          params={params}
        />
      )

      act(() => {
        runFrames(2, 0.016)
      })

      const createdMats = createSpy.mock.results
        .map((r) => r.value as THREE.ShaderMaterial)
        .filter((m) => m?.uniforms?.uLensStrength)
      expect(createdMats.length).toBeGreaterThanOrEqual(8)
      createdMats.forEach((mat) => {
        expect(mat.uniforms.uLensStrength.value).toBeCloseTo(1.5, 5)
        expect(mat.uniforms.uLensSign.value).toBe(-1)
        expect(mat.uniforms.uCursorActive.value).toBeCloseTo(0.8, 5)
        expect((mat.uniforms.uCursorXZ.value as THREE.Vector2).x).toBeCloseTo(1.2, 5)
        expect((mat.uniforms.uCursorXZ.value as THREE.Vector2).y).toBeCloseTo(-2.5, 5)
      })
    } finally {
      createSpy.mockRestore()
    }
  })
})
