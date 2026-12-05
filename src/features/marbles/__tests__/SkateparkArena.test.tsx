import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import * as THREE from 'three'
import { SkateparkArena } from '@/features/marbles/scene/SkateparkArena'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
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
})
