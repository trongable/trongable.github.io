import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import * as THREE from 'three'
import { clearFrameRegistry, runFrames } from '@/testUtils/r3fTestUtils'

vi.mock('button-sounds/react', () => ({
  useButtonSounds: vi.fn(),
}))

import { useButtonSounds } from 'button-sounds/react'
import { MarbleCascade } from '@/features/marbles/scene/MarbleCascade'
import { analyticalMarbleRaycast } from '@/features/marbles/scene/MarbleMeshSlot'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import { THEME_PALETTES } from '@/context/ThemeContext'

const TEST_THEME = THEME_PALETTES.yellow

describe('MarbleCascade Component', () => {
  const sampleSpecs = MARBLE_SPECS.slice(0, 3)
  let triggerSpy: ReturnType<typeof vi.fn<() => void>>

  beforeEach(() => {
    clearFrameRegistry()
    vi.clearAllMocks()
    triggerSpy = vi.fn<() => void>()
    vi.mocked(useButtonSounds).mockImplementation((ref) => {
      React.useEffect(() => {
        const el = ref.current
        if (!el) return
        const onDown = () => triggerSpy()
        el.addEventListener('pointerdown', onDown)
        return () => el.removeEventListener('pointerdown', onDown)
      }, [ref])
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('plays tonal-on via useButtonSounds hook when tapping any marble on /marbles', () => {
    render(
      <MarbleCascade
        theme={TEST_THEME}
        specs={sampleSpecs}
        isPaused={false}
        isGlitching={false}
      />
    )

    expect(useButtonSounds).toHaveBeenCalledWith(
      expect.objectContaining({ current: expect.any(HTMLButtonElement) }),
      'tonal-on',
      { volume: 0.45, pitchVariation: 0.1 }
    )

    const marble = screen.getByTestId(`marbles-marble-${sampleSpecs[0].id}`)
    fireEvent.pointerDown(marble)

    expect(triggerSpy).toHaveBeenCalledTimes(1)
  })

  it('cycles glitching marbles through random textures with chromatic pop & restores original image on end', () => {
    const mockTextures = sampleSpecs.map((spec) => {
      const tex = new THREE.Texture() as THREE.Texture<HTMLImageElement>
      tex.name = spec.id
      return tex
    })
    const originalLoad = THREE.TextureLoader.prototype.load
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (
      url: string,
      onLoad?: (tex: THREE.Texture<HTMLImageElement>) => void
    ) {
      const matchIdx = sampleSpecs.findIndex((s) => s.imageUrl === url)
      const tex = mockTextures[matchIdx >= 0 ? matchIdx : 0]
      onLoad?.(tex)
      return tex
    })

    const { container, rerender } = render(
      <MarbleCascade
        theme={TEST_THEME}
        specs={sampleSpecs}
        isPaused={false}
        isGlitching={false}
      />
    )

    try {
      const shaderMats = Array.from(
        container.querySelectorAll('shadermaterial')
      ) as unknown as Array<{ uniforms: Record<string, { value: unknown }> }>
      expect(shaderMats).toHaveLength(3)

      // Populate Three.js ShaderMaterial uniforms on the jsdom element refs
      sampleSpecs.forEach((spec, idx) => {
        shaderMats[idx].uniforms = {
          uMap: { value: mockTextures[idx] },
          uHasMap: { value: true },
          uImageAspect: { value: spec.imageAspect },
          uSwirlPhase: { value: spec.swirlPhase },
          uGlitchIntensity: { value: 0 },
          uGlitchOffset: { value: new THREE.Vector2(0, 0) },
        }
      })

      // Advance a frame cleanly before glitch
      act(() => {
        runFrames(1, 0.016)
      })

      const meshes = Array.from(container.querySelectorAll('mesh')) as unknown as THREE.Mesh[]
      expect(meshes).toHaveLength(3)

      // Force glitch burst start
      rerender(
        <MarbleCascade
          theme={TEST_THEME}
          specs={sampleSpecs}
          isPaused={false}
          isGlitching={true}
        />
      )

      act(() => {
        runFrames(1, 0.05)
      })

      // At least 1 marble is actively glitching with 1.12x scale pop, chromatic aberration, and swapped texture
      const glitchedIndices: number[] = []
      meshes.forEach((m, idx) => {
        const expectedPop = sampleSpecs[idx].radius * 1.12
        if (Math.abs(m.scale.x - expectedPop) < 0.002) {
          glitchedIndices.push(idx)
        }
      })
      expect(glitchedIndices.length).toBeGreaterThanOrEqual(1)
      glitchedIndices.forEach((idx) => {
        expect(shaderMats[idx].uniforms.uGlitchIntensity.value).toBe(1.0)
        expect(shaderMats[idx].uniforms.uMap.value).not.toBe(mockTextures[idx])
      })

      // End glitch burst -> every marble must settle back on its own original texture & radius
      rerender(
        <MarbleCascade
          theme={TEST_THEME}
          specs={sampleSpecs}
          isPaused={false}
          isGlitching={false}
        />
      )

      act(() => {
        runFrames(1, 0.016)
      })

      sampleSpecs.forEach((spec, idx) => {
        expect(shaderMats[idx].uniforms.uGlitchIntensity.value).toBe(0)
        expect(shaderMats[idx].uniforms.uMap.value).toBe(mockTextures[idx])
        expect(shaderMats[idx].uniforms.uImageAspect.value).toBe(spec.imageAspect)
        expect(Math.abs(meshes[idx].scale.x - spec.radius)).toBeLessThan(0.001)
      })
    } finally {
      THREE.TextureLoader.prototype.load = originalLoad
    }
  })

  it('intersects marbles via analytical O(1) sphere raycasting without triangle tests', () => {
    const sphereMesh = new THREE.Mesh()
    sphereMesh.position.set(1, -1.5, -2)
    sphereMesh.scale.setScalar(0.32)
    sphereMesh.updateMatrixWorld()

    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(1, -1.5, 4),
      new THREE.Vector3(0, 0, -1)
    )
    const hits: THREE.Intersection[] = []
    analyticalMarbleRaycast.call(sphereMesh, raycaster, hits)

    expect(hits).toHaveLength(1)
    expect(hits[0].object).toBe(sphereMesh)
    expect(hits[0].point.z).toBeCloseTo(-2 + 0.32, 4)

    const missRaycaster = new THREE.Raycaster(
      new THREE.Vector3(2.5, -1.5, 4),
      new THREE.Vector3(0, 0, -1)
    )
    const misses: THREE.Intersection[] = []
    analyticalMarbleRaycast.call(sphereMesh, missRaycaster, misses)
    expect(misses).toHaveLength(0)
  })

  it('never disposes or reloads marble textures when parent props update during zoom/mayhem transitions', () => {
    const texDisposeSpies = sampleSpecs.map(() => vi.fn())
    const originalLoad = THREE.TextureLoader.prototype.load
    const loadSpy = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (
      url: string,
      onLoad?: (tex: THREE.Texture<HTMLImageElement>) => void
    ) {
      const idx = Math.max(0, sampleSpecs.findIndex((s) => s.imageUrl === url))
      const tex = new THREE.Texture() as THREE.Texture<HTMLImageElement>
      tex.dispose = texDisposeSpies[idx]
      onLoad?.(tex)
      return tex
    })

    try {
      const { rerender, unmount } = render(
        <MarbleCascade
          theme={TEST_THEME}
          specs={sampleSpecs}
          isPaused={false}
          isGlitching={false}
          mayhemMode={false}
        />
      )

      expect(loadSpy).toHaveBeenCalledTimes(3)
      loadSpy.mockClear()

      // Simulate parent re-renders across zoom/mayhem state changes
      for (let step = 0; step < 5; step++) {
        rerender(
          <MarbleCascade
            theme={TEST_THEME}
            specs={sampleSpecs}
            isPaused={false}
            isGlitching={step % 2 === 1}
            mayhemMode={step >= 2}
          />
        )
      }

      expect(loadSpy).not.toHaveBeenCalled()
      texDisposeSpies.forEach((spy) => expect(spy).not.toHaveBeenCalled())

      unmount()
      texDisposeSpies.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1))
    } finally {
      THREE.TextureLoader.prototype.load = originalLoad
    }
  })

  it('preserves existing GPU marble textures across dropTrigger increments (Redrop)', () => {
    const texDisposeSpies = sampleSpecs.map(() => vi.fn())
    const originalLoad = THREE.TextureLoader.prototype.load
    const loadSpy = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (
      url: string,
      onLoad?: (tex: THREE.Texture<HTMLImageElement>) => void
    ) {
      const idx = Math.max(0, sampleSpecs.findIndex((s) => s.imageUrl === url))
      const tex = new THREE.Texture() as THREE.Texture<HTMLImageElement>
      tex.dispose = texDisposeSpies[idx]
      onLoad?.(tex)
      return tex
    })

    try {
      const { rerender, unmount } = render(
        <MarbleCascade
          theme={TEST_THEME}
          specs={sampleSpecs}
          dropTrigger={0}
          isPaused={false}
          isGlitching={false}
        />
      )

      expect(loadSpy).toHaveBeenCalledTimes(3)
      loadSpy.mockClear()

      // Shuffling order and incrementing dropTrigger must NOT re-mount slots or reload textures
      const reordered = [sampleSpecs[2], sampleSpecs[0], sampleSpecs[1]]
      rerender(
        <MarbleCascade
          theme={TEST_THEME}
          specs={reordered}
          dropTrigger={1}
          isPaused={false}
          isGlitching={false}
        />
      )

      expect(loadSpy).not.toHaveBeenCalled()
      texDisposeSpies.forEach((spy) => expect(spy).not.toHaveBeenCalled())

      unmount()
      texDisposeSpies.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1))
    } finally {
      THREE.TextureLoader.prototype.load = originalLoad
    }
  })
})
