import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import * as THREE from 'three'
import { MenuItemBadge } from '@/features/topologies/badge/MenuItemBadge'
import { DCHC_FRAMES } from '@/features/topologies/config/badgeAssets'
import { SWAP_IMAGE_FRAGMENT_SHADER } from '@/features/topologies/badge/swapImageShader'
import {
  clearFrameRegistry,
  setMockThreeState,
  stepFrame,
} from '@/testUtils/r3fTestUtils'

function setupSwapMaterialUniforms(container: HTMLElement) {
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
  return { swapMesh, bgMesh, shaderEl }
}

describe('SwapImageBadge (dchc)', () => {
  beforeEach(() => {
    clearFrameRegistry()
    const cam = new THREE.PerspectiveCamera()
    cam.position.set(0, 0, 5)
    cam.updateMatrixWorld()
    setMockThreeState({ camera: cam })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses 50/50 Capitol vs transparent shield.png weighting, deduplicates loads, and cycles slowly on global glitch', () => {
    expect(DCHC_FRAMES).toHaveLength(8)
    const shieldSlots = DCHC_FRAMES.filter((src) => src === '/images/dchc/shield.png')
    const capitolSlots = DCHC_FRAMES.filter((src) => src.startsWith('/images/dchc/capitol-'))
    expect(shieldSlots).toHaveLength(4)
    expect(capitolSlots).toHaveLength(4)
    expect(SWAP_IMAGE_FRAGMENT_SHADER).toContain('uGlitchOffset')
    expect(SWAP_IMAGE_FRAGMENT_SHADER).toContain('max(max(texR.a, texG.a), texB.a)')

    const mockTextures = new Map<string, THREE.Texture<HTMLImageElement>>(
      Array.from(new Set(DCHC_FRAMES)).map((url, idx) => {
        const t = new THREE.Texture() as THREE.Texture<HTMLImageElement>
        t.name = `dchc-${idx}`
        return [url, t]
      })
    )
    const loadSpy = vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url) => {
      return mockTextures.get(url) ?? (new THREE.Texture() as THREE.Texture<HTMLImageElement>)
    })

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

    expect(loadSpy).toHaveBeenCalledTimes(5)
    expect(screen.getByTestId('badge-text')).toHaveTextContent('dchc')
    expect(screen.queryByTestId('image-badge-dchc')).not.toBeInTheDocument()
    expect(container.querySelector('cylindergeometry')).toBeNull()
    expect(container.querySelector('torusgeometry')).toBeNull()
    expect(container.querySelector('icosahedrongeometry')).toBeNull()

    const { swapMesh, bgMesh, shaderEl } = setupSwapMaterialUniforms(container)

    // Trigger global glitch -> cycles slowly (120ms per frame) across DCHC_FRAMES
    clearFrameRegistry()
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

    act(() => {
      stepFrame(0.05)
    })
    expect(swapMesh.visible).toBe(true)
    expect(bgMesh.visible).toBe(false)
    expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(1.0)
    const firstGlitchTex = shaderEl.uniforms.uMap.value

    // 50ms later (< 120ms): stays on firstGlitchTex (slower global cycling)
    act(() => {
      stepFrame(0.05)
    })
    expect(shaderEl.uniforms.uMap.value).toBe(firstGlitchTex)

    // 80ms later (total 130ms >= 120ms): advances to next frame
    act(() => {
      stepFrame(0.08)
    })
    expect(shaderEl.uniforms.uMap.value).not.toBe(firstGlitchTex)

    // End global glitch -> immediately settles back as standard dchc text badge
    clearFrameRegistry()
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

    act(() => {
      stepFrame(0.016)
    })

    expect(swapMesh.visible).toBe(false)
    expect(bgMesh.visible).toBe(true)
    expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(0)
    expect(screen.getByTestId('badge-text')).toHaveTextContent('dchc')
  })

  it('glitches into one persisted DCHC image with jitter & chromatic aberration on hover, then glitches back to text on unhover', () => {
    const mockTextures = DCHC_FRAMES.map((_, idx) => {
      const t = new THREE.Texture() as THREE.Texture<HTMLImageElement>
      t.name = `dchc-hover-${idx}`
      return t
    })
    vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation((url) => {
      const idx = DCHC_FRAMES.indexOf(url)
      return mockTextures[idx >= 0 ? idx : 0]
    })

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

    const { swapMesh, bgMesh, shaderEl } = setupSwapMaterialUniforms(container)

    // Hover start -> enters quick entry glitch (0.22s)
    clearFrameRegistry()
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

    act(() => {
      stepFrame(0.05)
      stepFrame(0.25)
    })

    expect(swapMesh.visible).toBe(true)
    expect(bgMesh.visible).toBe(false)
    expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(1.0)
    const persistedTex = shaderEl.uniforms.uMap.value
    expect(persistedTex).not.toBeNull()

    act(() => {
      stepFrame(0.06)
      stepFrame(0.06)
      stepFrame(0.06)
    })
    expect(shaderEl.uniforms.uMap.value).toBe(persistedTex)
    expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(1.0)

    // Unhover -> quick exit glitch stays showing image briefly (hover-exit ~220ms)
    clearFrameRegistry()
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

    act(() => {
      stepFrame(0.05)
    })
    expect(swapMesh.visible).toBe(true)

    act(() => {
      stepFrame(0.22)
    })
    expect(swapMesh.visible).toBe(false)
    expect(bgMesh.visible).toBe(true)
    expect(shaderEl.uniforms.uGlitchIntensity.value).toBe(0)
    expect(screen.getByTestId('badge-text')).toHaveTextContent('dchc')
  })
})
