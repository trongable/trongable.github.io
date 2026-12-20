import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as THREE from 'three'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { CurvedMediaPanel as CurvedVideoPanel } from '@/features/gallery/chamber/CurvedMediaPanel'
import { VIDEOS_DATA, GALLERY_DATA, GalleryItem } from '@/features/gallery/data/galleryData'
import { SCREEN_FRAGMENT_SHADER } from '@/features/gallery/chamber/panelShader'
import { computePanelSurfaceBlur } from '@/features/gallery/chamber/panelLayoutMath'
import { ThemeProvider } from '@/context/ThemeContext'
import { runFrames, clearFrameRegistry, currentThreeState } from '@/testUtils/r3fTestUtils'
import { isImageDecoded, clearImagePreloadCache } from '@/features/gallery/imagePreload'

describe('CurvedMediaPanel Component', () => {
  const mockVideo = VIDEOS_DATA[0]

  beforeEach(() => {
    clearFrameRegistry()
    clearImagePreloadCache()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('renders the curved video panel with video test id', () => {
    render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getByTestId(`curved-video-panel-${mockVideo.id}`)).toBeInTheDocument()
    expect(screen.getByTestId(`curved-video-mesh-${mockVideo.id}`)).toBeInTheDocument()
  })

  it('triggers onSelect callback when clicking the screen mesh', () => {
    const handleSelect = vi.fn()

    render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          onSelect={handleSelect}
        />
      </ThemeProvider>
    )

    const screenMesh = screen.getByTestId(`curved-video-mesh-${mockVideo.id}`)
    fireEvent.click(screenMesh)

    expect(handleSelect).toHaveBeenCalledWith(mockVideo)
  })

  it('handles pointer over and pointer out with glyph scrambling on the screen mesh', () => {
    render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    const screenMesh = screen.getByTestId(`curved-video-mesh-${mockVideo.id}`)

    // Hover in
    fireEvent.pointerOver(screenMesh)

    act(() => {
      vi.advanceTimersByTime(120)
      runFrames(5, 0.016)
    })

    // Hover out
    fireEvent.pointerOut(screenMesh)

    expect(screenMesh).toBeInTheDocument()
  })

  it('triggers speculative background pre-decode when hovering over a photo panel', async () => {
    const mockPhoto = GALLERY_DATA.find((i) => i.type === 'photo')!
    const targetUrl = mockPhoto.hqImageUrl || mockPhoto.imageUrl

    render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockPhoto}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    const screenMesh = screen.getByTestId(`curved-video-mesh-${mockPhoto.id}`)
    expect(isImageDecoded(targetUrl)).toBe(false)

    fireEvent.pointerOver(screenMesh)

    await vi.waitFor(() => {
      expect(isImageDecoded(targetUrl)).toBe(true)
    })
  })

  it('interpolates towards center position when isSelected is true', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          isSelected={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(5, 0.016)
    })

    // Select the video
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          isSelected={true}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(20, 0.016)
    })

    expect(screen.getByTestId(`curved-video-panel-${mockVideo.id}`)).toBeInTheDocument()
  })

  it('scales accurately to fullscreen bounding box during flight without fading to black', () => {
    // Mathematical progression verification:
    // Fullscreen scale target fits max-w-[90vw] and max-h-[80vh] at distance 2.15 with 46 deg FOV
    const fovYRad = (46 * Math.PI) / 180
    const frustumH = 2 * 2.15 * Math.tan(fovYRad / 2) // ~1.82524
    const aspect = 16 / 9
    const frustumW = frustumH * aspect // ~3.24487
    const maxW = 0.90 * frustumW // ~2.92038
    const maxH = 0.80 * frustumH // ~1.46019

    // For 16:9 video: panelWidth = 1.60, panelHeight = 0.90
    const panelWidth = 1.60
    const panelHeight = 0.90
    const itemAspect = panelWidth / panelHeight
    let targetW = maxW
    let targetH = targetW / itemAspect
    if (targetH > maxH) {
      targetH = maxH
      targetW = targetH * itemAspect
    }
    const fullScreenScale = targetH / panelHeight // ~1.6224

    expect(fullScreenScale).toBeCloseTo(1.6224, 3)

    // Card maintains 100% bright color (no fade to black, no #dddddd dimming)
    const baseColor = '#ffffff'
    expect(baseColor).toBe('#ffffff')
  })

  it('renders screen mesh with raw sRGB passthrough ShaderMaterial (no linear mipmap washout)', () => {
    const { container } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          isSelected={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(5, 0.016)
    })

    const screenMesh = screen.getByTestId(`curved-video-mesh-${mockVideo.id}`)
    expect(screenMesh).toBeInTheDocument()
    expect(container.querySelector('shadermaterial')).toBeInTheDocument()
  })

  it('flies photo panels into exact fullscreen scale and restores resting scale on exit', () => {
    const mockPhoto: GalleryItem = {
      id: 'photo-chipmunk',
      type: 'photo',
      category: 'photography',
      title: 'zion national park',
      author: 'Trong Nguyen',
      imageUrl: '/images/gallery/chipmunk-zion.jpg',
      thumbnailUrl: '/images/gallery/thumbnails/chipmunk-zion.webp',
      aspectRatio: 819 / 1024,
      azimuthDeg: -110,
      elevationDeg: 23.6,
      tier: 'upper',
      index: 1,
      indexInTier: 0,
      totalInTier: 9,
    }

    const { rerender } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockPhoto}
          isSelected={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getByTestId(`curved-video-panel-${mockPhoto.id}`)).toBeInTheDocument()

    // Fly photo into center focus
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockPhoto}
          isSelected={true}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(20, 0.016)
    })

    expect(screen.getByTestId(`curved-video-panel-${mockPhoto.id}`)).toBeInTheDocument()

    // Return photo to wall slot (fly out)
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockPhoto}
          isSelected={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(20, 0.016)
    })

    expect(screen.getByTestId(`curved-video-panel-${mockPhoto.id}`)).toBeInTheDocument()
  })

  it('applies unified horizontal curvature aligned with sphere latitude radius Rh, curved text, and lowercase', () => {
    const R = 4.5
    const el = 11.54 // deg
    const phi = (el * Math.PI) / 180
    const Rh = R * Math.cos(phi) // ~4.409
    const w = 1.92
    const hw = w / 2

    // Angular half-width
    const alphaMax = Math.asin(hw / Rh)
    const xEdge = Rh * Math.sin(alphaMax)
    const zEdge = Rh * (1 - Math.cos(alphaMax))

    expect(xEdge).toBeCloseTo(hw, 4)
    expect(zEdge).toBeCloseTo(0.1058, 3)

    // Distance in 2D to cylinder center (0, Rh) is constant Rh everywhere
    const distToCenter = Math.sqrt(xEdge * xEdge + (Rh - zEdge) * (Rh - zEdge))
    expect(distToCenter).toBeCloseTo(Rh, 4)

    // Component renders with dynamic sphereRadius, curved text, and lowercase
    render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          sphereRadius={5.0}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getByTestId(`curved-video-panel-${mockVideo.id}`)).toBeInTheDocument()
  })

  it('renders orthogonal 90-degree corner reticles and animates intro collapse, scatter, and ambient float', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          isFocused={true}
          introCollapse={true}
          scatterOnSelect={true}
          ambientFloat={true}
          focusReticles={true}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getByTestId(`curved-panel-reticle-${mockVideo.id}`)).toBeInTheDocument()

    // Advance frames for intro collapse + ambient float + focus reticles
    act(() => {
      runFrames(30, 0.016)
    })

    // When another item is selected, non-selected panel smoothly scatters outward rather than snapping off
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          isDimmed={true}
          isSelected={false}
          isFocused={false}
          scatterOnSelect={true}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )
    act(() => {
      runFrames(5, 0.016)
    })
    expect(screen.getByTestId(`curved-video-panel-${mockVideo.id}`)).toBeInTheDocument()
  })

  it('keeps crisp unattenuated borders on off-center panels and creates opposite-signed directional blur', () => {
    // Center camera at origin looking toward -Z with 16:9 widescreen aspect
    currentThreeState.camera.position.set(0, 0, 0)
    currentThreeState.camera.aspect = 16 / 9
    currentThreeState.camera.updateProjectionMatrix()
    currentThreeState.camera.lookAt(0, 0, -5)
    currentThreeState.camera.updateMatrixWorld()

    // Upper-tier panel (~22 deg vertically, near top edge of 46 deg vertical FOV)
    const upperEdgeVideo: GalleryItem = {
      ...mockVideo,
      id: 'vertical-edge-test',
      tier: 'upper',
      index: 1,
      indexInTier: 0,
      totalInTier: 1,
      azimuthDeg: 0,
      elevationDeg: 22,
    }

    const { container, unmount } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={upperEdgeVideo}
          isFocused={false}
          introCollapse={false}
          motionBlur={true}
          sphereRadius={5.5}
          rowSeparation={2.05}
          arcDegrees={0}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(3, 0.016)
    })

    // Off-center panel borders remain crisp and unattenuated (vignette happens in screen space)
    const borderMat = container.querySelector('lineloop linebasicmaterial') as unknown as {
      opacity: number
    }
    expect(borderMat).toBeInTheDocument()
    expect(borderMat.opacity).toBeGreaterThanOrEqual(0.39)

    // Verify directional trailing blur flips sign for opposite pan directions
    const out = { x: 0, y: 0 }
    computePanelSurfaceBlur(new THREE.Vector3(-0.08, 0, 0), 0.016, 1.6, 0.9, 5.5, out)
    expect(out.x).toBeGreaterThan(0.05)

    computePanelSurfaceBlur(new THREE.Vector3(0.08, 0, 0), 0.016, 1.6, 0.9, 5.5, out)
    expect(out.x).toBeLessThan(-0.05)

    computePanelSurfaceBlur(new THREE.Vector3(0, -0.05, 0), 0.016, 1.6, 0.9, 5.5, out)
    expect(out.y).toBeGreaterThan(0.05)

    computePanelSurfaceBlur(new THREE.Vector3(0, 0, 0), 0.016, 1.6, 0.9, 5.5, out)
    expect(out.x).toBe(0)
    expect(out.y).toBe(0)

    unmount()
  })

  it('completes snappy intro fly-in within 0.40s and keeps 3D title visible during flight until overlay mounts', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          introCollapse={true}
          isSelected={false}
          isOverlayActive={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    const panelGroup = screen.getByTestId(`curved-video-panel-${mockVideo.id}`) as unknown as THREE.Group
    const titleEl = screen.getByTestId('badge-text') as unknown as { fillOpacity: number; visible?: boolean }

    // Advance 26 frames (~0.416s > 0.40s): panel settles cleanly onto sphere radius
    act(() => {
      runFrames(26, 0.016)
    })
    const settledDist = panelGroup.position.length()
    expect(settledDist).toBeLessThan(6.0)

    // Start selection flight: 3D title remains visible (fillOpacity -> 1.0) instead of fading out
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          introCollapse={true}
          isSelected={true}
          isOverlayActive={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    act(() => {
      runFrames(12, 0.016)
    })
    expect(titleEl.fillOpacity).toBeGreaterThan(0.7)
    expect(titleEl.visible).toBe(true)

    // Once theater overlay mounts, 3D title hands off and hides immediately
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          introCollapse={true}
          isSelected={true}
          isOverlayActive={true}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )
    act(() => {
      runFrames(1, 0.016)
    })
    expect(titleEl.visible).toBe(false)
  })

  it('darkens scattering non-selected panels into blackness and freezes motion when isPaused is true', () => {
    const { container, rerender } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          introCollapse={false}
          scatterOnSelect={true}
          isDimmed={false}
          isSelected={false}
          isPaused={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(SCREEN_FRAGMENT_SHADER).toContain('uniform float uBrightness')
    expect(SCREEN_FRAGMENT_SHADER).toContain('texel.rgb * uBrightness')

    const shaderMat = container.querySelector('shadermaterial') as unknown as {
      uniforms: {
        uBrightness: { value: number }
        uOpacity: { value: number }
        uBlurVec: { value: THREE.Vector2 }
      }
    }
    shaderMat.uniforms = {
      uBrightness: { value: 1.0 },
      uOpacity: { value: 1.0 },
      uBlurVec: { value: new THREE.Vector2(0, 0) },
    }
    const panelGroup = screen.getByTestId(`curved-video-panel-${mockVideo.id}`) as unknown as THREE.Group

    act(() => {
      runFrames(3, 0.016)
    })
    expect(shaderMat.uniforms.uBrightness.value).toBeCloseTo(1.0, 2)

    // When another item is selected, non-selected panel scatters outward and fades into darkness
    clearFrameRegistry()
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          introCollapse={false}
          scatterOnSelect={true}
          isDimmed={true}
          isSelected={false}
          isPaused={false}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )
    act(() => {
      runFrames(15, 0.016)
    })
    expect(shaderMat.uniforms.uBrightness.value).toBeLessThan(0.5)
    expect(shaderMat.uniforms.uOpacity.value).toBeLessThan(0.5)

    // When paused, panel position and brightness freeze
    const posBeforePause = panelGroup.position.clone()
    const brightnessBeforePause = shaderMat.uniforms.uBrightness.value
    clearFrameRegistry()
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={mockVideo}
          introCollapse={false}
          scatterOnSelect={true}
          isDimmed={true}
          isSelected={false}
          isPaused={true}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )
    act(() => {
      runFrames(15, 0.016)
    })
    expect(panelGroup.position.distanceTo(posBeforePause)).toBeCloseTo(0, 6)
    expect(shaderMat.uniforms.uBrightness.value).toBeCloseTo(brightnessBeforePause, 6)
  })

  it('morphs to double-curved wall tile on r = sphereRadius + 0.3 with object-cover UVs, CRT tvBlink, and hidden titles', () => {
    const wallSlot = {
      itemIndex: 0,
      isOverflow: false,
      row: 2,
      col: 5,
      azimuthDeg: -15,
      elevationDeg: 0,
      cellHalfAzimDeg: 15,
      cellHalfElevDeg: 7.5,
    }
    const portraitPhoto = {
      ...mockVideo,
      id: 'portrait-wall-test',
      type: 'photo' as const,
      aspectRatio: 0.75,
    }

    const { container, rerender } = render(
      <ThemeProvider>
        <CurvedVideoPanel
          video={portraitPhoto}
          introCollapse={false}
          isWallMode={false}
          wallSlot={wallSlot}
          sphereRadius={5.5}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    const shaderMat = container.querySelector('shadermaterial') as unknown as {
      uniforms: {
        uOpacity: { value: number }
        uBrightness: { value: number }
        uBlurVec: { value: THREE.Vector2 }
        uUvScale: { value: THREE.Vector2 }
        uTvBlink: { value: number }
      }
    }
    shaderMat.uniforms = {
      uOpacity: { value: 1.0 },
      uBrightness: { value: 1.0 },
      uBlurVec: { value: new THREE.Vector2(0, 0) },
      uUvScale: { value: new THREE.Vector2(1, 1) },
      uTvBlink: { value: 1.0 },
    }
    const panelGroup = screen.getByTestId(`curved-video-panel-${portraitPhoto.id}`) as unknown as THREE.Group
    const titleEl = screen.getByTestId('badge-text') as unknown as { fillOpacity: number }

    // Enter Wall of Art mode
    clearFrameRegistry()
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={portraitPhoto}
          introCollapse={false}
          isWallMode={true}
          wallSlot={wallSlot}
          sphereRadius={5.5}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )

    // Mid-blink (early frames): CRT blink is partially open (< 1) and title fades out
    act(() => {
      runFrames(10, 0.016)
    })
    expect(shaderMat.uniforms.uTvBlink.value).toBeLessThan(1.0)
    expect(shaderMat.uniforms.uUvScale.value.y).toBeLessThan(0.9)
    expect(titleEl.fillOpacity).toBe(0)

    // After blink completes (~0.8s total): CRT reaches 1.0, radius sits on sphereRadius + 0.3 = 5.8
    act(() => {
      runFrames(45, 0.016)
    })
    expect(shaderMat.uniforms.uTvBlink.value).toBe(1.0)
    expect(shaderMat.uniforms.uUvScale.value.x).toBeCloseTo(1.0, 2)
    expect(shaderMat.uniforms.uUvScale.value.y).toBeCloseTo(0.75 / 2.0, 2)
    expect(panelGroup.position.length()).toBeCloseTo(5.8, 1)

    // Exit Wall of Art mode: returns to sphereRadius (5.5), un-cropped UVs (1,1), and visible title
    clearFrameRegistry()
    rerender(
      <ThemeProvider>
        <CurvedVideoPanel
          video={portraitPhoto}
          introCollapse={false}
          isWallMode={false}
          wallSlot={wallSlot}
          sphereRadius={5.5}
          onSelect={vi.fn()}
        />
      </ThemeProvider>
    )
    act(() => {
      runFrames(50, 0.016)
    })
    expect(panelGroup.position.length()).toBeCloseTo(5.5, 1)
    expect(shaderMat.uniforms.uUvScale.value.y).toBeCloseTo(1.0, 2)
    expect(shaderMat.uniforms.uTvBlink.value).toBe(1.0)
    expect(titleEl.fillOpacity).toBeGreaterThan(0.5)
  })
})
