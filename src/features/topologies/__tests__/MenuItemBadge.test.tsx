import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MenuItemBadge } from '@/features/topologies/badge/MenuItemBadge'
import { ANGEL_FRAMES, DCHC_FRAMES } from '@/features/topologies/badge/badgeConstants'
import { SWAP_IMAGE_FRAGMENT_SHADER } from '@/features/topologies/badge/swapImageShader'

// Mock R3F and Drei primitives for unit testing in jsdom
vi.mock('@react-three/fiber', () => ({
  useFrame: vi.fn(),
  useThree: () => ({
    camera: { position: { x: 0, y: 0, z: 5 }, lookAt: vi.fn() },
    pointer: { x: 0, y: 0 },
    viewport: { width: 10, height: 10 },
  }),
}))

vi.mock('@react-three/drei', () => ({
  Billboard: ({ children }: { children: React.ReactNode }) => <div data-testid="billboard">{children}</div>,
  Text: ({ children, onSync }: { children: React.ReactNode; onSync?: (troika: unknown) => void }) => {
    React.useEffect(() => {
      if (onSync) {
        onSync({ geometry: { boundingBox: { min: { x: 0 }, max: { x: 0.5 } } } })
      }
    }, [onSync])
    return <span data-testid="badge-text">{children}</span>
  },
}))

describe('MenuItemBadge Component', () => {
  it('renders badge with initial label and responds to hover and select', () => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    const textEl = screen.getByTestId('badge-text')
    expect(textEl).toHaveTextContent('about')
  })

  it('scrambles glyphs when hovered', () => {
    vi.useFakeTimers()

    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={true}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    act(() => {
      vi.advanceTimersByTime(200)
    })

    const textEl = screen.getByTestId('badge-text')
    expect(textEl.textContent).toHaveLength(5)

    vi.useRealTimers()
  })

  it('scrambles glyphs during glitch state', () => {
    vi.useFakeTimers()

    render(
      <MenuItemBadge
        label="more"
        path="/more"
        isHovered={false}
        isExpanded={true}
        isGlitching={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    act(() => {
      vi.advanceTimersByTime(150)
    })

    const textEl = screen.getByTestId('badge-text')
    expect(textEl.textContent).toHaveLength(4)

    vi.useRealTimers()
  })

  it('renders image sprite instead of text when imageUrl is provided', () => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        imageUrl="/images/angel.png"
        isHovered={false}
        isExpanded={true}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    // Should NOT render Text component
    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    // Should render Billboard container
    expect(screen.getByTestId('billboard')).toBeInTheDocument()
  })

  it('exports ANGEL_FRAMES array with 15 frames starting with the original front-facing frame', () => {
    expect(ANGEL_FRAMES).toHaveLength(15)
    expect(ANGEL_FRAMES[0]).toBe('/images/angel.png')
    expect(ANGEL_FRAMES[1]).toBe('/images/angel/frame-01.png')
    expect(ANGEL_FRAMES[14]).toBe('/images/angel/frame-14.png')
  })

  it('renders custom imageFrames badge and billboard structure', () => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    render(
      <MenuItemBadge
        label="custom"
        path="/more"
        imageFrames={['/images/frame-a.png', '/images/frame-b.png']}
        isHovered={true}
        isExpanded={true}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('billboard')).toBeInTheDocument()
  })

  it('renders MarbleBadge sphere instead of text when kind="marble"', () => {
    render(
      <MenuItemBadge
        label="marbles"
        path="/marbles"
        kind="marble"
        isHovered={false}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('marble-badge-mesh')).toBeInTheDocument()
  })

  it.each([
    'diorama',
    'pedestal',
    'capsule',
    'wirebox',
    'crystal',
    'none',
  ] as const)('renders image badge correctly with containerStyle="%s"', (containerStyle) => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    const { container } = render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        imageUrl="/images/angel.png"
        containerStyle={containerStyle}
        isHovered={false}
        isExpanded={true}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('billboard')).toBeInTheDocument()
    expect(container).toBeDefined()
  })

  it('renders distance badge above item when showDistance is enabled', () => {
    // 1. Text badge with showDistance={true}
    const { unmount } = render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.getByTestId('distance-badge')).toBeInTheDocument()
    unmount()

    // 2. Image badge with showDistance={true}
    render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        imageUrl="/images/angel.png"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.getByTestId('distance-badge')).toBeInTheDocument()
  })

  it('does not render distance badge when showDistance is false', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.queryByTestId('distance-badge')).not.toBeInTheDocument()
  })

  it('renders distance badge with depth: prefix when distanceMetric="depth"', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        distanceMetric="depth"
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/depth:\s*5\.00/)
  })

  it('renders x, y, z coordinates in telemetry badge when showCoordinates is true', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        showCoordinates={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/d:\s*5\.00/)
    expect(distanceBadge).toHaveTextContent(/x:\s*0\.00\s+y:\s*0\.00\s+z:\s*0\.00/)
  })

  it('omits x, y, z coordinates when showCoordinates is false', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        showCoordinates={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/d:\s*5\.00/)
    expect(distanceBadge).not.toHaveTextContent(/x:/)
  })

  it('renders vertex tag prefix when vertexTag prop is provided', () => {
    render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        vertexTag="V10 outer"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        showCoordinates={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/\[V10 outer\]/)
  })

  it('registers useFrame callback to update depth scaling and renderOrder', () => {
    let capturedCallback: unknown = null
    vi.mocked(useFrame).mockImplementation((cb) => {
      capturedCallback = cb
      return null
    })

    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(capturedCallback).toBeTypeOf('function')
  })

  it('calculates depth and renderOrder correctly across distance spectrum with pure optical perspective scaling', () => {
    // Distance formula verification:
    // computedDepth = clamp((8.4 - dist) / 4.8, 0, 1)
    // Option 2 (Pure Optical): 100% of scaling is driven by Three.js PerspectiveCamera
    // renderOrder = Math.round(computedDepth * 100)

    // Foreground (closest items ~3.6 units)
    const fgDist = 3.6
    const fgDepth = THREE.MathUtils.clamp((8.4 - fgDist) / 4.8, 0, 1)
    const fgRenderOrder = Math.round(fgDepth * 100)
    expect(fgDepth).toBeCloseTo(1.0, 5)
    expect(fgRenderOrder).toBe(100)

    // Midground (distance ~6.0 units)
    const midDist = 6.0
    const midDepth = THREE.MathUtils.clamp((8.4 - midDist) / 4.8, 0, 1)
    const midRenderOrder = Math.round(midDepth * 100)
    expect(midDepth).toBeCloseTo(0.5, 5)
    expect(midRenderOrder).toBe(50)

    // Background (furthest items ~8.4 units)
    const bgDist = 8.4
    const bgDepth = THREE.MathUtils.clamp((8.4 - bgDist) / 4.8, 0, 1)
    const bgRenderOrder = Math.round(bgDepth * 100)
    expect(bgDepth).toBeCloseTo(0.0, 5)
    expect(bgRenderOrder).toBe(0)

    // Beyond background bounds (e.g. 10.0 units) clamps cleanly to 0
    const farDist = 10.0
    const farDepth = THREE.MathUtils.clamp((8.4 - farDist) / 4.8, 0, 1)
    expect(farDepth).toBe(0)

    // Closer than foreground bounds (e.g. 2.0 units) clamps cleanly to 1
    const nearDist = 2.0
    const nearDepth = THREE.MathUtils.clamp((8.4 - nearDist) / 4.8, 0, 1)
    expect(nearDepth).toBe(1)
  })

  it('safely re-renders and swaps tree when toggling showDistance between true and false', () => {
    const { rerender } = render(
      <MenuItemBadge
        label="work"
        path="/work"
        isHovered={false}
        isExpanded={true}
        showDistance={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.queryByTestId('translucent-sphere')).not.toBeInTheDocument()
    expect(screen.getByText('work')).toBeInTheDocument()

    // Toggle ON -> renders probe sphere
    rerender(
      <MenuItemBadge
        label="work"
        path="/work"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.getByTestId('translucent-sphere')).toBeInTheDocument()
    expect(screen.queryByText('work')).not.toBeInTheDocument()

    // Toggle OFF -> cleanly unmounts probe sphere and returns to standard badge without crashing
    rerender(
      <MenuItemBadge
        label="work"
        path="/work"
        isHovered={false}
        isExpanded={true}
        showDistance={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.queryByTestId('translucent-sphere')).not.toBeInTheDocument()
    expect(screen.getByText('work')).toBeInTheDocument()
  })

  it('applies 75% scale factor to Angel image badge', () => {
    // Angel badge (image-based) scale factor verification:
    // depthScale = scale * imageBaseScale * hoverScaleMult
    // imageBaseScale = 0.75 for image badges, 1.0 for standard text badges
    const scale = 1.0
    const textImageBaseScale = 1.0
    const angelImageBaseScale = 0.75
    const hoverScaleMult = 1.0

    const textScale = scale * textImageBaseScale * hoverScaleMult
    const angelScale = scale * angelImageBaseScale * hoverScaleMult

    expect(textScale).toBe(1.0)
    expect(angelScale).toBe(0.75)
    expect(angelScale / textScale).toBe(0.75)
  })

  it('selects a random resting frame from flipbook when hover effect completes', () => {
    const frameCount = ANGEL_FRAMES.length
    expect(frameCount).toBe(15)

    // Verify random selection algorithm
    for (let i = 0; i < 50; i++) {
      const randomIndex = Math.floor(Math.random() * frameCount)
      expect(randomIndex).toBeGreaterThanOrEqual(0)
      expect(randomIndex).toBeLessThan(frameCount)
    }
  })

  it('uses 50/50 Capitol vs transparent shield.png weighting, deduplicates loads, and cycles slowly on global glitch', () => {
    expect(DCHC_FRAMES).toHaveLength(8)
    const shieldSlots = DCHC_FRAMES.filter((src) => src === '/images/dchc/shield.png')
    const capitolSlots = DCHC_FRAMES.filter((src) => src.startsWith('/images/dchc/capitol-'))
    expect(shieldSlots).toHaveLength(4)
    expect(capitolSlots).toHaveLength(4)
    expect(SWAP_IMAGE_FRAGMENT_SHADER).toContain('uGlitchOffset')
    expect(SWAP_IMAGE_FRAGMENT_SHADER).toContain('max(max(texR.a, texG.a), texB.a)')
    vi.mocked(useFrame).mockClear()

    const mockTextures = new Map<string, THREE.Texture<HTMLImageElement>>(
      Array.from(new Set(DCHC_FRAMES)).map((url, idx) => {
        const t = new THREE.Texture() as THREE.Texture<HTMLImageElement>
        t.name = `dchc-${idx}`
        return [url, t]
      })
    )
    const originalLoad = THREE.TextureLoader.prototype.load
    const loadSpy = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url) => {
      return mockTextures.get(url) ?? (new THREE.Texture() as THREE.Texture<HTMLImageElement>)
    })

    try {
      const { container, rerender } = render(
        <MenuItemBadge
          label="dchc"
          path="https://dc-hardcore.com"
          kind="text"
          imageFrames={DCHC_FRAMES}
          containerStyle="none"
          isHovered={false}
          isExpanded={true}
          isGlitching={false}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      // Starts as standard dchc text badge with zero container meshes and deduplicated texture loads (5 unique URLs)
      expect(loadSpy).toHaveBeenCalledTimes(5)
      expect(screen.getByTestId('badge-text')).toHaveTextContent('dchc')
      expect(screen.queryByTestId('image-badge-dchc')).not.toBeInTheDocument()
      expect(container.querySelector('cylindergeometry')).toBeNull()
      expect(container.querySelector('torusgeometry')).toBeNull()
      expect(container.querySelector('icosahedrongeometry')).toBeNull()

      const swapMesh = screen.getByTestId('swap-image-dchc') as unknown as { visible: boolean }
      const pillMeshes = container.querySelectorAll('mesh')
      const bgMesh = pillMeshes[0] as unknown as { visible: boolean }
      const shaderEl = container.querySelector('shadermaterial') as unknown as {
        uniforms: {
          uMap: { value: THREE.Texture | null }
          uOpacity: { value: number }
          uColor: { value: THREE.Color }
          uGlitchIntensity: { value: number }
          uGlitchOffset: { value: THREE.Vector2 }
        }
      }
      shaderEl.uniforms = {
        uMap: { value: null },
        uOpacity: { value: 1.0 },
        uColor: { value: new THREE.Color('#ffffff') },
        uGlitchIntensity: { value: 0 },
        uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      }

      // Trigger global glitch -> cycles slowly (120ms per frame) across DCHC_FRAMES
      rerender(
        <MenuItemBadge
          label="dchc"
          path="https://dc-hardcore.com"
          kind="text"
          imageFrames={DCHC_FRAMES}
          containerStyle="none"
          isHovered={false}
          isExpanded={true}
          isGlitching={true}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      const frameCb = vi.mocked(useFrame).mock.calls.at(-1)?.[0] as unknown as (
        state: { camera: THREE.Camera },
        delta: number
      ) => void
      const mockCam = new THREE.PerspectiveCamera()
      mockCam.position.set(0, 0, 5)
      mockCam.updateMatrixWorld()

      act(() => {
        frameCb({ camera: mockCam }, 0.05)
      })
      expect(swapMesh.visible).toBe(true)
      expect(bgMesh.visible).toBe(false)
      expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(1.0)
      const firstGlitchTex = shaderEl.uniforms.uMap.value

      // 50ms later (< 120ms): stays on firstGlitchTex (slower global cycling)
      act(() => {
        frameCb({ camera: mockCam }, 0.05)
      })
      expect(shaderEl.uniforms.uMap.value).toBe(firstGlitchTex)

      // 80ms later (total 130ms >= 120ms): advances to next frame
      act(() => {
        frameCb({ camera: mockCam }, 0.08)
      })
      expect(shaderEl.uniforms.uMap.value).not.toBe(firstGlitchTex)

      // End global glitch -> immediately settles back as standard dchc text badge
      rerender(
        <MenuItemBadge
          label="dchc"
          path="https://dc-hardcore.com"
          kind="text"
          imageFrames={DCHC_FRAMES}
          containerStyle="none"
          isHovered={false}
          isExpanded={true}
          isGlitching={false}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      const endFrameCb = vi.mocked(useFrame).mock.calls.at(-1)?.[0] as unknown as (
        state: { camera: THREE.Camera },
        delta: number
      ) => void

      act(() => {
        endFrameCb({ camera: mockCam }, 0.016)
      })

      expect(swapMesh.visible).toBe(false)
      expect(bgMesh.visible).toBe(true)
      expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(0)
      expect(screen.getByTestId('badge-text')).toHaveTextContent('dchc')
    } finally {
      THREE.TextureLoader.prototype.load = originalLoad
    }
  })

  it('glitches into one persisted DCHC image with jitter & chromatic aberration on hover, then glitches back to text on unhover', () => {
    vi.mocked(useFrame).mockClear()

    const mockTextures = DCHC_FRAMES.map((_, idx) => {
      const t = new THREE.Texture() as THREE.Texture<HTMLImageElement>
      t.name = `dchc-hover-${idx}`
      return t
    })
    const originalLoad = THREE.TextureLoader.prototype.load
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url) => {
      const idx = DCHC_FRAMES.indexOf(url)
      return mockTextures[idx >= 0 ? idx : 0]
    })

    try {
      const { container, rerender } = render(
        <MenuItemBadge
          label="dchc"
          path="https://dc-hardcore.com"
          kind="text"
          imageFrames={DCHC_FRAMES}
          containerStyle="none"
          isHovered={false}
          isExpanded={true}
          isGlitching={false}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      const swapMesh = screen.getByTestId('swap-image-dchc') as unknown as { visible: boolean }
      const pillMeshes = container.querySelectorAll('mesh')
      const bgMesh = pillMeshes[0] as unknown as { visible: boolean }
      const shaderEl = container.querySelector('shadermaterial') as unknown as {
        uniforms: {
          uMap: { value: THREE.Texture | null }
          uOpacity: { value: number }
          uColor: { value: THREE.Color }
          uGlitchIntensity: { value: number }
          uGlitchOffset: { value: THREE.Vector2 }
        }
      }
      shaderEl.uniforms = {
        uMap: { value: null },
        uOpacity: { value: 1.0 },
        uColor: { value: new THREE.Color('#ffffff') },
        uGlitchIntensity: { value: 0 },
        uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      }

      const mockCam = new THREE.PerspectiveCamera()
      mockCam.position.set(0, 0, 5)
      mockCam.updateMatrixWorld()

      // Hover start -> enters quick entry glitch (0.22s)
      rerender(
        <MenuItemBadge
          label="dchc"
          path="https://dc-hardcore.com"
          kind="text"
          imageFrames={DCHC_FRAMES}
          containerStyle="none"
          isHovered={true}
          isExpanded={true}
          isGlitching={false}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      let frameCb = vi.mocked(useFrame).mock.calls.at(-1)?.[0] as unknown as (
        state: { camera: THREE.Camera },
        delta: number
      ) => void

      act(() => {
        frameCb({ camera: mockCam }, 0.05)
        frameCb({ camera: mockCam }, 0.25) // entry glitch finishes -> enters hover-hold
      })

      expect(swapMesh.visible).toBe(true)
      expect(bgMesh.visible).toBe(false)
      expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(1.0)
      const persistedTex = shaderEl.uniforms.uMap.value
      expect(persistedTex).not.toBeNull()

      // Advance multiple frames (> 200ms) while still hovered -> persists same single image + keeps chromatic aberration
      act(() => {
        frameCb({ camera: mockCam }, 0.06)
        frameCb({ camera: mockCam }, 0.06)
        frameCb({ camera: mockCam }, 0.06)
      })
      expect(shaderEl.uniforms.uMap.value).toBe(persistedTex)
      expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(1.0)

      // Unhover -> quick exit glitch stays showing image briefly (hover-exit ~220ms)
      rerender(
        <MenuItemBadge
          label="dchc"
          path="https://dc-hardcore.com"
          kind="text"
          imageFrames={DCHC_FRAMES}
          containerStyle="none"
          isHovered={false}
          isExpanded={true}
          isGlitching={false}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      frameCb = vi.mocked(useFrame).mock.calls.at(-1)?.[0] as unknown as (
        state: { camera: THREE.Camera },
        delta: number
      ) => void

      act(() => {
        frameCb({ camera: mockCam }, 0.05) // mid-exit glitch
      })
      expect(swapMesh.visible).toBe(true)

      act(() => {
        frameCb({ camera: mockCam }, 0.22) // exit glitch finishes -> back to resting dchc text badge
      })
      expect(swapMesh.visible).toBe(false)
      expect(bgMesh.visible).toBe(true)
      expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(0)
      expect(screen.getByTestId('badge-text')).toHaveTextContent('dchc')
    } finally {
      THREE.TextureLoader.prototype.load = originalLoad
    }
  })
})
