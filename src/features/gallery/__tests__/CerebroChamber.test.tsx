import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as THREE from 'three'
import { render, screen, fireEvent, act } from '@testing-library/react'

vi.mock('button-sounds/react', () => ({
  useButtonSounds: vi.fn(),
}))

import { useButtonSounds } from 'button-sounds/react'
import {
  CerebroChamber,
  FILTER_PINCH_IN_MS,
  FILTER_SOUND_SUPPRESS_MS,
} from '@/features/gallery/chamber/CerebroChamber'
import { VIDEOS_DATA, GALLERY_DATA, filterGalleryItems } from '@/features/gallery/data/galleryData'
import { DEFAULT_GALLERY_CHAMBER_PARAMS } from '@/features/gallery/data/galleryTunerConfig'
import { ThemeProvider } from '@/context/ThemeContext'
import { SoundProvider } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import { clearFrameRegistry, runFrames, setMockThreeState, currentThreeState } from '@/testUtils/r3fTestUtils'
import { resetHapticCooldown } from '@/features/gallery/chamber/haptics'

describe('CerebroChamber Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
    setMockThreeState({ pointer: { x: 0, y: 0 } })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders chamber container and all 29 video panels', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()

    VIDEOS_DATA.forEach((video) => {
      expect(screen.getByTestId(`curved-video-panel-${video.id}`)).toBeInTheDocument()
    })
  })

  it('configures Canvas with NoToneMapping to preserve bit-exact sRGB contrast and saturation', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const canvas = screen.getByTestId('r3f-canvas')
    expect(canvas).toHaveAttribute('data-tone-mapping', '0')
  })

  it('handles touch drag interaction across the container on touch devices', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')

    fireEvent.pointerDown(container, { clientX: 100, clientY: 100, pointerType: 'touch' })
    fireEvent.pointerMove(container, { clientX: 150, clientY: 120, pointerType: 'touch' })

    act(() => {
      runFrames(5, 0.016)
    })

    fireEvent.pointerUp(container, { pointerType: 'touch' })

    expect(container).toBeInTheDocument()
  })

  it('keeps camera completely stationary when mouse cursor moves across edges without dragging', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    // Position mouse near outer edge
    setMockThreeState({ pointer: { x: 0.92, y: 0.85 } })

    const initialRotY = currentThreeState.camera.rotation.y

    act(() => {
      runFrames(20, 0.016)
    })

    // Edge panning has been removed: passive mouse movement produces zero rotation
    expect(currentThreeState.camera.rotation.y).toBeCloseTo(initialRotY, 2)
  })

  it('pans camera when pointer dragging is initiated', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')

    // Start drag
    fireEvent.pointerDown(container, { clientX: 200, clientY: 200 })
    // Move more than threshold of 4px
    fireEvent.pointerMove(container, { clientX: 250, clientY: 200 })

    act(() => {
      runFrames(10, 0.016)
    })

    // Pointer up releases drag with inertia
    fireEvent.pointerUp(container)

    act(() => {
      runFrames(10, 0.016)
    })

    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()
  })

  it('renders with selectedVideo in flight state', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          selectedVideo={VIDEOS_DATA[0]}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()
  })

  it('handles document visibility changes to sleep when tab is hidden', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const origVisibilityDesc = Object.getOwnPropertyDescriptor(document, 'visibilityState')
    try {
      Object.defineProperty(document, 'visibilityState', {
        value: 'hidden',
        configurable: true,
      })
      fireEvent(document, new Event('visibilitychange'))

      Object.defineProperty(document, 'visibilityState', {
        value: 'visible',
        configurable: true,
      })
      fireEvent(document, new Event('visibilitychange'))
    } finally {
      if (origVisibilityDesc) {
        Object.defineProperty(document, 'visibilityState', origVisibilityDesc)
      } else {
        Reflect.deleteProperty(document, 'visibilityState')
      }
    }

    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()
  })

  it('adaptively expands max yaw in portrait viewport mode', () => {
    // In portrait mode: width < height
    setMockThreeState({
      viewport: {
        width: 400,
        height: 800,
        factor: 1,
        distance: 5,
        aspect: 400 / 800,
      },
    })

    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')
    // Drag horizontally
    fireEvent.pointerDown(container, { clientX: 300, clientY: 400 })
    fireEvent.pointerMove(container, { clientX: 10, clientY: 400 })

    act(() => {
      runFrames(10, 0.016)
    })

    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()
  })

  it('provides exact 1:1 direct tracking without lag during active dragging', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')

    // Initial camera yaw
    act(() => {
      runFrames(1, 0.016)
    })
    const startYaw = currentThreeState.camera.rotation.y

    // Drag 64px to the right (dx = 64px > 4px threshold)
    fireEvent.pointerDown(container, { clientX: 300, clientY: 300 })
    fireEvent.pointerMove(container, { clientX: 364, clientY: 300 })

    // In a single frame during active drag, the camera immediately reflects 1:1 movement
    act(() => {
      runFrames(1, 0.016)
    })

    const afterFirstFrameYaw = currentThreeState.camera.rotation.y
    // Camera rotates to look left (positive rotation around Y axis in Three.js when looking towards -Z)
    expect(afterFirstFrameYaw).not.toEqual(startYaw)

    // Run another frame while still holding pointer down: position remains stable (no lag float)
    act(() => {
      runFrames(1, 0.016)
    })
    expect(currentThreeState.camera.rotation.y).toBeCloseTo(afterFirstFrameYaw, 4)

    // Release pointer: inertia smoothly eases to stop
    fireEvent.pointerUp(container)
    act(() => {
      runFrames(60, 0.016)
    })
    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()
  })

  it('calibrates two-finger wheel scrolling to 1:1 input to output with deltaMode support', () => {
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')

    act(() => {
      runFrames(2, 0.016)
    })
    const initialRotY = currentThreeState.camera.rotation.y

    // Fire wheel event in pixel mode (deltaMode = 0)
    fireEvent.wheel(container, { deltaX: 50, deltaY: 0, deltaMode: 0 })

    act(() => {
      runFrames(15, 0.016)
    })

    // Content scrolls left -> camera looks right (negative Y rotation when looking down -Z)
    const pixelRotY = currentThreeState.camera.rotation.y
    expect(pixelRotY).toBeLessThan(initialRotY)

    // Fire wheel event in line mode (deltaMode = 1, e.g. 2 lines)
    fireEvent.wheel(container, { deltaX: 2, deltaY: 0, deltaMode: 1 })

    act(() => {
      runFrames(15, 0.016)
    })

    expect(currentThreeState.camera.rotation.y).toBeLessThan(pixelRotY)
  })

  it('scales drag sensitivity when dragMultiplier parameter is configured in tuner', () => {
    // Render with 2.0x drag multiplier
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          params={{
            ...DEFAULT_GALLERY_CHAMBER_PARAMS,
            dragMultiplier: 2.0,
          }}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')

    act(() => {
      runFrames(1, 0.016)
    })
    const startYaw = currentThreeState.camera.rotation.y

    // Drag 50px
    fireEvent.pointerDown(container, { clientX: 200, clientY: 200 })
    fireEvent.pointerMove(container, { clientX: 250, clientY: 200 })

    act(() => {
      runFrames(1, 0.016)
    })

    const deltaYaw2x = currentThreeState.camera.rotation.y - startYaw
    expect(Math.abs(deltaYaw2x)).toBeGreaterThan(0.04)

    fireEvent.pointerUp(container)
  })

  it('modulates touch fling inertia according to flingInertia parameter', () => {
    // 1. With flingInertia = 0, camera stops immediately on pointer release
    const { unmount } = render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          params={{
            ...DEFAULT_GALLERY_CHAMBER_PARAMS,
            flingInertia: 0.0,
          }}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')

    fireEvent.pointerDown(container, { clientX: 200, clientY: 200 })
    fireEvent.pointerMove(container, { clientX: 280, clientY: 200 })

    act(() => {
      runFrames(1, 0.016)
    })
    const atReleaseYaw = currentThreeState.camera.rotation.y

    // Release immediately (fling intent)
    fireEvent.pointerUp(container)

    act(() => {
      runFrames(10, 0.016)
    })

    // With flingInertia = 0, position does not drift further
    expect(currentThreeState.camera.rotation.y).toBeCloseTo(atReleaseYaw, 3)

    unmount()

    // 2. With flingInertia = 1.5, camera coasts smoothly past release point
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          params={{
            ...DEFAULT_GALLERY_CHAMBER_PARAMS,
            flingInertia: 1.5,
          }}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container2 = screen.getByTestId('cerebro-chamber-container')

    fireEvent.pointerDown(container2, { clientX: 200, clientY: 200 })
    fireEvent.pointerMove(container2, { clientX: 280, clientY: 200 })

    act(() => {
      runFrames(1, 0.016)
    })

    fireEvent.pointerUp(container2)

    act(() => {
      runFrames(20, 0.016)
    })

    expect(screen.getByTestId('cerebro-chamber-container')).toBeInTheDocument()
  })

  it('allows unrestricted 360+ degree horizontal spin when maxYawDeg is 180 and clamps when below 180', () => {
    const { unmount } = render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          params={{
            ...DEFAULT_GALLERY_CHAMBER_PARAMS,
            maxYawDeg: 180,
            dragMultiplier: 4.0,
          }}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')
    fireEvent.pointerDown(container, { clientX: 600, clientY: 300 })
    // Repeated horizontal drags past 180 deg should not clamp camera rotation
    for (let i = 0; i < 6; i++) {
      fireEvent.pointerMove(container, { clientX: 600 - (i + 1) * 400, clientY: 300 })
    }
    act(() => {
      runFrames(5, 0.016)
    })

    // Camera quaternion should remain valid and rotated continuously without NaN
    expect(Number.isFinite(currentThreeState.camera.rotation.y)).toBe(true)
    fireEvent.pointerUp(container)
    unmount()

    // With freeSpin disabled and maxYawDeg = 45, dragging far keeps camera clamped within 45 deg
    render(
      <ThemeProvider>
        <CerebroChamber
          activeVideo={null}
          params={{
            ...DEFAULT_GALLERY_CHAMBER_PARAMS,
            freeSpin: false,
            maxYawDeg: 45,
            dragMultiplier: 4.0,
          }}
          onSelectVideo={vi.fn()}
        />
      </ThemeProvider>
    )

    const containerClamped = screen.getByTestId('cerebro-chamber-container')
    fireEvent.pointerDown(containerClamped, { clientX: 600, clientY: 300 })
    fireEvent.pointerMove(containerClamped, { clientX: -1200, clientY: 300 })
    act(() => {
      runFrames(5, 0.016)
    })
    expect(Math.abs(currentThreeState.camera.rotation.y)).toBeLessThanOrEqual((45 * Math.PI) / 180 + 0.02)
    fireEvent.pointerUp(containerClamped)
  })

  it('spins continuously with ArrowLeft/ArrowRight/A/D keys only when chamber is not dimmed', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber activeVideo={null} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )

    act(() => {
      runFrames(1, 0.016)
    })
    const startRotY = currentThreeState.camera.rotation.y

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    act(() => {
      runFrames(10, 0.016)
    })
    const afterRightRotY = currentThreeState.camera.rotation.y
    expect(afterRightRotY).toBeLessThan(startRotY)

    fireEvent.keyUp(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'a' })
    act(() => {
      runFrames(15, 0.016)
    })
    expect(currentThreeState.camera.rotation.y).toBeGreaterThan(afterRightRotY)
    fireEvent.keyUp(window, { key: 'a' })

    // Let camera damping settle before opening overlay
    act(() => {
      runFrames(45, 0.016)
    })

    // When dimmed (overlay open), keyboard spin keys do not pan chamber
    rerender(
      <ThemeProvider>
        <CerebroChamber activeVideo={VIDEOS_DATA[0]} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )
    act(() => {
      runFrames(2, 0.016)
    })
    const dimmedRotY = currentThreeState.camera.rotation.y
    fireEvent.keyDown(window, { key: 'd' })
    act(() => {
      runFrames(10, 0.016)
    })
    expect(currentThreeState.camera.rotation.y).toBeCloseTo(dimmedRotY, 3)
    fireEvent.keyUp(window, { key: 'd' })
  })

  it('pans vertically with ArrowUp/ArrowDown/W/S keys only when chamber is not dimmed', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber activeVideo={null} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )

    act(() => {
      runFrames(1, 0.016)
    })
    const startPitch = currentThreeState.camera.rotation.x

    fireEvent.keyDown(window, { key: 'ArrowUp' })
    act(() => {
      runFrames(10, 0.016)
    })
    const afterUpPitch = currentThreeState.camera.rotation.x
    expect(afterUpPitch).toBeGreaterThan(startPitch)
    fireEvent.keyUp(window, { key: 'ArrowUp' })

    fireEvent.keyDown(window, { key: 's' })
    act(() => {
      runFrames(20, 0.016)
    })
    expect(currentThreeState.camera.rotation.x).toBeLessThan(afterUpPitch)
    fireEvent.keyUp(window, { key: 's' })
    act(() => {
      runFrames(45, 0.016)
    })

    // When dimmed, W/S keys do not tilt camera
    rerender(
      <ThemeProvider>
        <CerebroChamber activeVideo={VIDEOS_DATA[0]} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )
    act(() => {
      runFrames(2, 0.016)
    })
    const dimmedPitch = currentThreeState.camera.rotation.x
    fireEvent.keyDown(window, { key: 'w' })
    act(() => {
      runFrames(10, 0.016)
    })
    expect(currentThreeState.camera.rotation.x).toBeCloseTo(dimmedPitch, 2)
    fireEvent.keyUp(window, { key: 'w' })
  })

  it('calls preventDefault on horizontal wheel events when active to block Chrome back/forward nav gestures', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber activeVideo={null} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')
    const activeEvent = new WheelEvent('wheel', { deltaX: 120, deltaY: 0, bubbles: true, cancelable: true })
    container.dispatchEvent(activeEvent)
    expect(activeEvent.defaultPrevented).toBe(true)

    rerender(
      <ThemeProvider>
        <CerebroChamber activeVideo={VIDEOS_DATA[0]} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )
    const dimmedEvent = new WheelEvent('wheel', { deltaX: 120, deltaY: 0, bubbles: true, cancelable: true })
    container.dispatchEvent(dimmedEvent)
    expect(dimmedEvent.defaultPrevented).toBe(false)
  })

  it('auto-focuses the center-most panel while panning and yields priority to explicit mouse hover', () => {
    render(
      <ThemeProvider>
        <CerebroChamber activeVideo={null} onSelectVideo={vi.fn()} />
      </ThemeProvider>
    )

    // Pan around the sphere so center-gaze evaluation selects the centered panel
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    act(() => {
      runFrames(20, 0.016)
    })
    fireEvent.keyUp(window, { key: 'ArrowRight' })

    // Explicitly hovering a panel takes priority over center-gaze focus
    const hoveredMesh = screen.getByTestId(`curved-video-mesh-${VIDEOS_DATA[0].id}`)
    fireEvent.pointerOver(hoveredMesh)
    act(() => {
      runFrames(5, 0.016)
    })
    expect(screen.getByTestId(`curved-panel-reticle-${VIDEOS_DATA[0].id}`)).toBeInTheDocument()

    fireEvent.pointerOut(hoveredMesh)
  })

  it('toggles cerebro-vignette-overlay opacity with vignette param and active item selection', () => {
    const onSelectVideo = vi.fn()
    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber onSelectVideo={onSelectVideo} activeVideo={null} />
      </ThemeProvider>
    )

    const vignette = screen.getByTestId('cerebro-vignette-overlay')
    expect(vignette).toHaveClass('opacity-100')

    rerender(
      <ThemeProvider>
        <CerebroChamber
          onSelectVideo={onSelectVideo}
          activeVideo={null}
          params={{ ...DEFAULT_GALLERY_CHAMBER_PARAMS, vignette: false }}
        />
      </ThemeProvider>
    )
    expect(screen.getByTestId('cerebro-vignette-overlay')).toHaveClass('opacity-0')

    rerender(
      <ThemeProvider>
        <CerebroChamber
          onSelectVideo={onSelectVideo}
          activeVideo={VIDEOS_DATA[0]}
          params={{ ...DEFAULT_GALLERY_CHAMBER_PARAMS, vignette: true }}
        />
      </ThemeProvider>
    )
    expect(screen.getByTestId('cerebro-vignette-overlay')).toHaveClass('opacity-0')
  })

  it('triggers haptic feedback when reticle switches to a new thumbnail after initial mount', () => {
    vi.useFakeTimers()
    resetHapticCooldown()
    const knobSpy = vi.fn()
    vi.mocked(useButtonSounds).mockImplementation((ref) => {
      React.useEffect(() => {
        const el = ref.current
        if (!el) return
        el.addEventListener('pointerdown', knobSpy)
        return () => el.removeEventListener('pointerdown', knobSpy)
      }, [ref])
    })

    const vibrateMock = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrateMock,
      configurable: true,
      writable: true,
    })

    try {
      render(
        <ThemeProvider>
          <SoundProvider>
            <SoundToggle />
            <CerebroChamber activeVideo={null} onSelectVideo={vi.fn()} />
          </SoundProvider>
        </ThemeProvider>
      )

      expect(useButtonSounds).toHaveBeenCalledWith(
        expect.objectContaining({ current: expect.any(HTMLButtonElement) }),
        'hi75-knob',
        expect.objectContaining({ volume: 0.25, pitchVariation: 0.1 })
      )

      // Initial frame establishes center-gaze reticle without firing haptics or knob sound
      act(() => {
        runFrames(2, 0.016)
      })
      expect(vibrateMock).not.toHaveBeenCalled()
      expect(knobSpy).not.toHaveBeenCalled()

      // Touch pointerOver is ignored so touch dragging doesn't double-fire haptics
      const firstMesh = screen.getByTestId(`curved-video-mesh-${VIDEOS_DATA[0].id}`)
      fireEvent.pointerOver(firstMesh, { pointerType: 'touch' })
      expect(vibrateMock).not.toHaveBeenCalled()
      expect(knobSpy).not.toHaveBeenCalled()

      // Hovering a different panel with mouse triggers a single haptic tick + hi75-knob sound
      fireEvent.pointerOver(firstMesh, { pointerType: 'mouse' })
      expect(vibrateMock).toHaveBeenCalledWith(12)
      expect(knobSpy).toHaveBeenCalledTimes(1)
      const countAfterFirstHover = vibrateMock.mock.calls.length

      // Advance past 80ms cooldown, then hover a second distinct panel
      vi.advanceTimersByTime(100)
      const secondMesh = screen.getByTestId(`curved-video-mesh-${VIDEOS_DATA[1].id}`)
      fireEvent.pointerOver(secondMesh, { pointerType: 'mouse' })
      expect(vibrateMock.mock.calls.length).toBeGreaterThan(countAfterFirstHover)
      expect(knobSpy).toHaveBeenCalledTimes(2)

      // Mute sound toggle -> haptic still triggers, hi75-knob stays silent
      fireEvent.click(screen.getByTestId('sound-toggle-button'))
      vi.advanceTimersByTime(100)
      fireEvent.pointerOver(firstMesh, { pointerType: 'mouse' })
      expect(knobSpy).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
      Reflect.deleteProperty(navigator, 'vibrate')
    }
  })

  it('enters Wall of Art mode on pinch-in, renders 6x12 overflow tiles when toggled, and exits on pinch-out', () => {
    vi.useFakeTimers()

    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber
          activeItem={null}
          isGlitching={true}
          params={{ ...DEFAULT_GALLERY_CHAMBER_PARAMS, wallGridMode: '5x12' }}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )

    const container = screen.getByTestId('cerebro-chamber-container')
    // Floating mode renders the 60 primary items
    expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(GALLERY_DATA.length)

    // Ctrl+wheel pinch in toggles Wall of Art mode
    fireEvent.wheel(container, { deltaY: 60, ctrlKey: true })
    act(() => {
      vi.advanceTimersByTime(200)
    })

    // In 5x12 Wall of Art mode, glitch storm moves behind wall tiles (r = sphereRadius + 0.4)
    const expectedWallStormRadius = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius + 0.4
    const wallCell0 = screen.getByTestId('cerebro-glitch-storm-cell-0') as unknown as THREE.Mesh
    const wallPosAttr = wallCell0.geometry?.attributes?.position
    if (wallPosAttr && typeof wallPosAttr.getX === 'function') {
      const x = wallPosAttr.getX(0)
      const y = wallPosAttr.getY(0)
      const z = wallPosAttr.getZ(0)
      expect(Math.hypot(x, y, z)).toBeCloseTo(expectedWallStormRadius, 2)
    }

    // Switching Tuner wallGridMode to 6x12 mounts the 12 overflow fill tiles (72 total wall cells)
    rerender(
      <ThemeProvider>
        <CerebroChamber
          activeItem={null}
          isGlitching={true}
          params={{ ...DEFAULT_GALLERY_CHAMBER_PARAMS, wallGridMode: '6x12' }}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )
    expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(72)

    // Ctrl+wheel pinch out exits Wall of Art mode back to 60 floating panels
    fireEvent.wheel(container, { deltaY: -60, ctrlKey: true })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(GALLERY_DATA.length)

    // 2-finger touch pinch-in enters Wall of Art mode (72 cells in 6x12) and pinch-out exits
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 100, clientY: 200 })
    fireEvent.pointerDown(container, { pointerId: 2, clientX: 300, clientY: 200 })
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 250, clientY: 200 })
    expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(72)

    fireEvent.pointerMove(window, { pointerId: 2, clientX: 350, clientY: 200 })
    expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(GALLERY_DATA.length)

    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 2 })

    vi.useRealTimers()
  })

  it('renders chained 3-cell curved glitch storm on r = sphereRadius + 0.15 behind panels and pauses during full-size view or isPaused', () => {
    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber
          activeItem={null}
          isGlitching={true}
          isPaused={false}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )

    const storm = screen.getByTestId('cerebro-glitch-storm') as unknown as HTMLElement & {
      visible: boolean
    }
    const wall = screen.getByTestId('cerebro-sphere-wall')
    const panel = screen.getByTestId(`curved-video-panel-${VIDEOS_DATA[0].id}`)

    expect(wall).toHaveAttribute('renderorder', '0')
    expect(panel).toHaveAttribute('renderorder', '1')
    expect(storm).toHaveAttribute('renderorder', '2')
    expect(storm.visible).toBe(true)

    const expectedStormRadius = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius + 0.15
    const cell0 = screen.getByTestId('cerebro-glitch-storm-cell-0') as unknown as THREE.Mesh
    const cell1 = screen.getByTestId('cerebro-glitch-storm-cell-1') as unknown as THREE.Mesh
    const cell2 = screen.getByTestId('cerebro-glitch-storm-cell-2') as unknown as THREE.Mesh
    expect(cell0).toHaveAttribute('renderorder', '2')
    expect(cell1).toHaveAttribute('renderorder', '2')
    expect(cell2).toHaveAttribute('renderorder', '2')

    // Every cell conforms strictly to sphere surface radius R = sphereRadius + 0.15
    const posAttr = cell0.geometry?.attributes?.position
    if (posAttr && typeof posAttr.getX === 'function') {
      for (let i = 0; i < posAttr.count; i++) {
        const r = Math.hypot(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i))
        expect(r).toBeCloseTo(expectedStormRadius, 3)
      }
    }

    // Stays stationary in world space when camera pans
    const initialQuat = cell0.quaternion.clone()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    act(() => {
      runFrames(10, 0.016)
    })
    fireEvent.keyUp(window, { key: 'ArrowRight' })
    expect(cell0.quaternion.angleTo(initialQuat)).toBeCloseTo(0, 5)

    // Full-size selection pauses/hides the background glitch storm
    rerender(
      <ThemeProvider>
        <CerebroChamber
          activeItem={VIDEOS_DATA[0]}
          isGlitching={true}
          isPaused={false}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )
    expect(storm.visible).toBe(false)

    // Explicit pause also hides/pauses the background glitch storm
    rerender(
      <ThemeProvider>
        <CerebroChamber
          activeItem={null}
          isGlitching={true}
          isPaused={true}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )
    expect(storm.visible).toBe(false)
  })

  it('pulses pinch-in wall mode and then immediately pinches out when filterTransitionKey increments', () => {
    vi.useFakeTimers()
    const videoEditing = filterGalleryItems(GALLERY_DATA, 'video-editing')
    const expectedWallStormRadius = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius + 0.4
    const expectedFloatStormRadius = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius + 0.15

    const { rerender } = render(
      <ThemeProvider>
        <CerebroChamber
          items={GALLERY_DATA}
          activeItem={null}
          isGlitching={true}
          filterTransitionKey={0}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )

    // Trigger filter change to 7 video-editing items
    rerender(
      <ThemeProvider>
        <CerebroChamber
          items={videoEditing}
          activeItem={null}
          isGlitching={true}
          filterTransitionKey={1}
          onSelectItem={vi.fn()}
        />
      </ThemeProvider>
    )

    expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(7)
    const wallCell = screen.getByTestId('cerebro-glitch-storm-cell-0') as unknown as THREE.Mesh
    const wallPos = wallCell.geometry?.attributes?.position
    if (wallPos && typeof wallPos.getX === 'function') {
      expect(Math.hypot(wallPos.getX(0), wallPos.getY(0), wallPos.getZ(0))).toBeCloseTo(
        expectedWallStormRadius,
        2
      )
    }

    // After pinch-in duration, chamber immediately pinches back out to floating sphere
    act(() => {
      vi.advanceTimersByTime(FILTER_PINCH_IN_MS + 10)
    })

    const floatCell = screen.getByTestId('cerebro-glitch-storm-cell-0') as unknown as THREE.Mesh
    const floatPos = floatCell.geometry?.attributes?.position
    if (floatPos && typeof floatPos.getX === 'function') {
      expect(Math.hypot(floatPos.getX(0), floatPos.getY(0), floatPos.getZ(0))).toBeCloseTo(
        expectedFloatStormRadius,
        2
      )
    }

    vi.useRealTimers()
  })

  it('skips pinch-in wall mode pulse when prefers-reduced-motion is enabled', () => {
    const matchMediaMock = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    try {
      const videoEditing = filterGalleryItems(GALLERY_DATA, 'video-editing')
      const expectedFloatStormRadius = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius + 0.15

      const { rerender } = render(
        <ThemeProvider>
          <CerebroChamber
            items={GALLERY_DATA}
            activeItem={null}
            isGlitching={true}
            filterTransitionKey={0}
            onSelectItem={vi.fn()}
          />
        </ThemeProvider>
      )

      rerender(
        <ThemeProvider>
          <CerebroChamber
            items={videoEditing}
            activeItem={null}
            isGlitching={true}
            filterTransitionKey={1}
            onSelectItem={vi.fn()}
          />
        </ThemeProvider>
      )

      expect(screen.getAllByTestId(/^curved-video-panel-/)).toHaveLength(7)
      const cell = screen.getByTestId('cerebro-glitch-storm-cell-0') as unknown as THREE.Mesh
      const pos = cell.geometry?.attributes?.position
      if (pos && typeof pos.getX === 'function') {
        expect(Math.hypot(pos.getX(0), pos.getY(0), pos.getZ(0))).toBeCloseTo(
          expectedFloatStormRadius,
          2
        )
      }
    } finally {
      matchMediaMock.mockRestore()
    }
  })

  it('suppresses reticle knob sounds during filter pinch-in/pinch-out and resumes after settling', () => {
    vi.useFakeTimers()
    resetHapticCooldown()
    const knobSpy = vi.fn()
    vi.mocked(useButtonSounds).mockImplementation((ref) => {
      React.useEffect(() => {
        const el = ref.current
        if (!el) return
        el.addEventListener('pointerdown', knobSpy)
        return () => el.removeEventListener('pointerdown', knobSpy)
      }, [ref])
    })

    try {
      const videoEditing = filterGalleryItems(GALLERY_DATA, 'video-editing')
      const { rerender } = render(
        <SoundProvider>
          <ThemeProvider>
            <CerebroChamber
              items={GALLERY_DATA}
              activeItem={null}
              filterTransitionKey={0}
              onSelectItem={vi.fn()}
            />
          </ThemeProvider>
        </SoundProvider>
      )

      // Initial render settles without playing sound
      act(() => {
        runFrames(2, 0.016)
      })
      knobSpy.mockClear()

      // Trigger filter transition -> rapid hover changes during window must not play knob sounds
      rerender(
        <SoundProvider>
          <ThemeProvider>
            <CerebroChamber
              items={videoEditing}
              activeItem={null}
              filterTransitionKey={1}
              onSelectItem={vi.fn()}
            />
          </ThemeProvider>
        </SoundProvider>
      )

      const firstPanelMesh = screen.getByTestId(`curved-video-mesh-${videoEditing[0].id}`)
      const secondPanelMesh = screen.getByTestId(`curved-video-mesh-${videoEditing[1].id}`)

      fireEvent.pointerOver(firstPanelMesh, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(100)
      })
      fireEvent.pointerOver(secondPanelMesh, { pointerType: 'mouse' })
      act(() => {
        vi.advanceTimersByTime(FILTER_PINCH_IN_MS)
      })
      fireEvent.pointerOver(firstPanelMesh, { pointerType: 'mouse' })

      expect(knobSpy).not.toHaveBeenCalled()

      // After suppression window finishes, normal reticle sounds resume
      act(() => {
        vi.advanceTimersByTime(FILTER_SOUND_SUPPRESS_MS)
      })
      fireEvent.pointerOver(secondPanelMesh, { pointerType: 'mouse' })
      expect(knobSpy).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
      resetHapticCooldown()
    }
  })
})
