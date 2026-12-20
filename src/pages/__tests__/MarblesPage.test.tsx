import React from 'react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MarblesPage } from '@/pages/MarblesPage'
import { RouterProvider } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { SoundProvider } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { LocationWatcher } from '@/testUtils/pageTestUtils'

describe('MarblesPage Component', () => {
  afterEach(() => {
    window.location.hash = ''
    vi.useRealTimers()
  })

  it('renders marbles 3D scene without bio text or social icons, supports skatepark pinch, and navigates home', () => {
    window.location.hash = '#/marbles'

    render(
      <RouterProvider>
        <ThemeProvider>
          <LocationWatcher />
          <MarblesPage />
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('marbles-page')).toBeInTheDocument()
    expect(screen.getByTestId('marbles-scene-container')).toBeInTheDocument()
    expect(screen.getByTestId('r3f-canvas')).toBeInTheDocument()
    expect(screen.getByTestId('marbles-mesh-floor')).toBeInTheDocument()
    expect(screen.getByTestId('marbles-marble-cascade')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('marbles')

    // Bio text & social icons have been removed from the marbles page
    expect(screen.queryByTestId('gravitational-bio-text')).not.toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'Bio' })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Social Links' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('marbles-skatepark-arena')).not.toBeInTheDocument()

    // Wheel zoom-out / pinch-in spawns procedural skatepark arena with 4 cardinal center pads
    fireEvent.wheel(screen.getByTestId('marbles-scene-container'), { deltaY: 60 })
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-north')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-south')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-east')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-west')).toBeInTheDocument()

    // Wheel zoom-in / pinch-out keeps skatepark active below while returning camera
    fireEvent.wheel(screen.getByTestId('marbles-scene-container'), { deltaY: -60 })
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()

    // 2-finger pinch-in also activates the skatepark arena
    const container = screen.getByTestId('marbles-scene-container')
    fireEvent.pointerDown(container, { pointerId: 1, clientX: 100, clientY: 200 })
    fireEvent.pointerDown(container, { pointerId: 2, clientX: 300, clientY: 200 })
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 250, clientY: 200 })
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 2 })

    const backBtn = screen.getByRole('button', { name: /return home/i })
    fireEvent.click(backBtn)

    const watcher = screen.getByTestId('location-watcher')
    expect(watcher.getAttribute('data-search')).toContain('expanded=true')
  })

  it('freezes animations when ?paused=true and renders Marbles Tuner when ?tuner=true', () => {
    window.location.hash = '#/marbles?paused=true&tuner=true'

    render(
      <RouterProvider>
        <ThemeProvider>
          <TunerProvider>
            <MarblesPage />
          </TunerProvider>
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-effects-paused', 'true')
    expect(screen.getByTestId('geometry-tuner')).toBeInTheDocument()
    expect(screen.getByTestId('marbles-scene-hud-pill')).toBeInTheDocument()

    // Open the page-specific Marbles Tuner drawer
    fireEvent.click(screen.getByRole('button', { name: /toggle parameter drawer/i }))
    expect(screen.getByTestId('marbles-scene-tuner-tab')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'concave' })).toHaveClass('bg-[var(--theme-primary)]')
    expect(screen.getByRole('slider', { name: 'Floor Lens Strength' })).toHaveValue('0.55')
    expect(screen.getByRole('slider', { name: 'Floor Lens Radius' })).toHaveValue('2')
    expect(screen.getByRole('slider', { name: 'Floor Gravity Well Strength' })).toHaveValue('8')
    expect(screen.getByRole('slider', { name: 'Glitch Chromatic Aberration' })).toHaveValue('0')
    expect(screen.getByRole('slider', { name: 'Gravity' })).toHaveValue('9.8')
    expect(screen.getByRole('slider', { name: 'Bounce Elasticity' })).toHaveValue('0.5')
    expect(screen.getByRole('slider', { name: 'Glass Swirl' })).toHaveValue('0.06')
    expect(screen.getByRole('button', { name: 'surface' })).toHaveClass('bg-[var(--theme-primary)]')
    fireEvent.click(screen.getByRole('button', { name: 'reflection' }))
    fireEvent.click(screen.getByRole('button', { name: /re-drop randomized marbles/i }))

    fireEvent.click(screen.getByRole('button', { name: /hide tuner menu/i }))
    expect(screen.queryByTestId('geometry-tuner')).not.toBeInTheDocument()
  })

  it('starts Marble Mayhem after clicking any 3 marbles and follows the 3rd marble in POV on release', () => {
    window.location.hash = '#/marbles?random=false'

    render(
      <RouterProvider>
        <ThemeProvider>
          <MarblesPage />
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.queryByTestId('marbles-skatepark-arena')).not.toBeInTheDocument()

    const marble1 = screen.getByTestId('marbles-marble-marble-01')
    const marble2 = screen.getByTestId('marbles-marble-marble-02')
    const marble3 = screen.getByTestId('marbles-marble-marble-03')

    fireEvent.pointerDown(marble1, { clientX: 100, clientY: 200 })
    fireEvent.pointerUp(window, { clientX: 100, clientY: 200 })
    fireEvent.click(marble1)
    fireEvent.pointerDown(marble2, { clientX: 140, clientY: 200 })
    fireEvent.pointerUp(window, { clientX: 140, clientY: 200 })
    fireEvent.click(marble2)
    expect(screen.queryByTestId('marbles-skatepark-arena')).not.toBeInTheDocument()

    // 3rd marble click triggers Mayhem on pointerDown and follows marble-03 on pointerUp even if click misses
    fireEvent.pointerDown(marble3, { clientX: 180, clientY: 200 })
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
    fireEvent.pointerUp(window, { clientX: 180, clientY: 200 })
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-03')
    expect(screen.getByTestId('marbles-pov-hud')).toBeInTheDocument()
    expect(screen.queryByText(/pov ·/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Exit 3rd person POV' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()

    // Trailing click event from the same tap must not toggle bullet time
    fireEvent.click(marble3, { clientX: 180, clientY: 200 })
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-03')
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()
  })

  it('renders GpuGlitchOverlay clipped to the sky above the mesh floor when glitch fires', () => {
    vi.useFakeTimers()
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5)
    window.location.hash = '#/marbles'

    try {
      render(
        <RouterProvider>
          <ThemeProvider>
            <MarblesPage />
          </ThemeProvider>
        </RouterProvider>
      )

      expect(screen.queryByTestId('gpu-glitch-overlay')).not.toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(8500)
      })

      const overlay = screen.getByTestId('gpu-glitch-overlay')
      expect(overlay).toBeInTheDocument()
      expect(overlay.style.top).toBe('0%')
      const heightPct = parseFloat(overlay.style.height)
      expect(heightPct).toBeGreaterThan(10)
      expect(heightPct).toBeLessThan(80)
    } finally {
      randSpy.mockRestore()
    }
  })

  it('enters 3rd-person POV on marble click during mayhem mode, toggles bullet time on same marble, switches marbles, hides sound in machinima, and exits via pinch-in', () => {
    vi.useFakeTimers()
    window.location.hash = '#/marbles?random=false'

    render(
      <React.StrictMode>
        <RouterProvider>
          <ThemeProvider>
            <SoundProvider>
              <SoundToggle />
              <MarblesPage />
            </SoundProvider>
          </ThemeProvider>
        </RouterProvider>
      </React.StrictMode>
    )

    const marble1 = screen.getByTestId('marbles-marble-marble-01')
    const marble2 = screen.getByTestId('marbles-marble-marble-02')

    // Trigger Mayhem mode via 3 taps
    fireEvent.pointerDown(marble1)
    fireEvent.pointerDown(marble1)
    fireEvent.pointerDown(marble2)
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
    expect(screen.queryByTestId('marbles-pov-hud')).not.toBeInTheDocument()
    expect(screen.getByTestId('sound-toggle-button')).toBeInTheDocument()

    // Tap marble 1 via pointerDown -> pointerUp during mayhem -> enters 3rd-person POV
    fireEvent.pointerDown(marble1, { clientX: 200, clientY: 200 })
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200 })
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-01')
    expect(screen.getByTestId('marbles-pov-hud')).toBeInTheDocument()
    expect(screen.queryByText(/pov ·/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Exit 3rd person POV' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()

    // Click same marble 1 again under StrictMode -> activates bullet time (announced outside bottom bar, borderless vignette)
    fireEvent.pointerDown(marble1, { clientX: 200, clientY: 200 })
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200 })
    const bulletBadge = screen.getByTestId('marbles-bullet-time-badge')
    const bulletVignette = screen.getByTestId('marbles-bullet-time-vignette')
    expect(bulletBadge).toHaveTextContent('bullet time')
    expect(bulletBadge).toHaveAttribute('data-state', 'entering')
    expect(bulletVignette).toHaveAttribute('data-state', 'entering')
    expect(bulletVignette.className).not.toContain('border-')
    expect(screen.getByTestId('marbles-pov-hud')).not.toContainElement(bulletBadge)

    // Click another marble 2 -> smoothly transitions POV to marble-02
    fireEvent.click(marble2)
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-02')

    // Click marble 2 again -> toggles bullet time off with blow-out exit transition
    fireEvent.click(marble2)
    expect(screen.getByTestId('marbles-bullet-time-vignette')).toHaveAttribute('data-state', 'exiting')
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveAttribute('data-state', 'exiting')
    act(() => {
      vi.advanceTimersByTime(360)
    })
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()
    expect(screen.queryByTestId('marbles-bullet-time-vignette')).not.toBeInTheDocument()

    // Standalone bottom-left / bottom-right arrow buttons cycle through marbles (including wrap-around to marble-46)
    fireEvent.click(screen.getByRole('button', { name: 'Next marble POV' }))
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-03')

    fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-01')

    fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-46')

    // Missing a marble / clicking empty canvas does NOT exit POV mode
    const canvas = screen.getByTestId('r3f-canvas')
    fireEvent.click(canvas)
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-46')

    // Machinima mode hides all button elements including the global SoundToggle while allowing left/right side clicks to cycle marbles
    // and marble clicks to toggle bullet time
    const sceneContainer = screen.getByTestId('marbles-scene-container')
    vi.spyOn(sceneContainer, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 1000,
      bottom: 600,
      width: 1000,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Enter machinima mode' }))
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-machinima', 'true')
    expect(screen.queryByTestId('marbles-pov-hud')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Return home' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('sound-toggle-button')).not.toBeInTheDocument()

    // Left side click cycles to previous marble (marble-45)
    fireEvent.click(sceneContainer, { clientX: 100, clientY: 300 })
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-45')

    // Right side click cycles to next marble (marble-46)
    fireEvent.click(sceneContainer, { clientX: 900, clientY: 300 })
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-46')

    // Clicking the focused marble directly toggles bullet time without cycling prev/next
    const marble46 = screen.getByTestId('marbles-marble-marble-46')
    fireEvent.click(marble46, { clientX: 500, clientY: 350 })
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-bullet-time', 'true')
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-46')
    expect(screen.getByTestId('marbles-bullet-time-vignette')).toBeInTheDocument()
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()

    // First Escape exits Machinima mode back to POV HUD and restores SoundToggle; second Escape exits POV mode
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('marbles-page')).not.toHaveAttribute('data-machinima')
    expect(screen.getByTestId('sound-toggle-button')).toBeInTheDocument()
    expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-46')
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveTextContent('bullet time')

    // Exit POV via 2-finger pinch-in gesture
    fireEvent.pointerDown(sceneContainer, { pointerId: 10, clientX: 100, clientY: 200 })
    fireEvent.pointerDown(sceneContainer, { pointerId: 11, clientX: 300, clientY: 200 })
    fireEvent.pointerMove(window, { pointerId: 11, clientX: 200, clientY: 200 })
    fireEvent.pointerUp(window, { pointerId: 10 })
    fireEvent.pointerUp(window, { pointerId: 11 })
    expect(screen.queryByTestId('marbles-pov-hud')).not.toBeInTheDocument()
  })

  it('cycles POV arrows in numerical marble ID order even when marbles are randomized on load', () => {
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.37)
    window.location.hash = '#/marbles'

    try {
      render(
        <RouterProvider>
          <ThemeProvider>
            <MarblesPage />
          </ThemeProvider>
        </RouterProvider>
      )

      const m1 = screen.getByTestId('marbles-marble-marble-01')
      const m2 = screen.getByTestId('marbles-marble-marble-02')
      fireEvent.pointerDown(m1)
      fireEvent.pointerDown(m1)
      fireEvent.pointerDown(m2)

      fireEvent.click(screen.getByTestId('marbles-marble-marble-08'))
      expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-08')

      fireEvent.click(screen.getByRole('button', { name: 'Next marble POV' }))
      expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-09')

      fireEvent.click(screen.getByRole('button', { name: 'Next marble POV' }))
      expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-10')

      fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
      fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
      expect(screen.getByTestId('marbles-page')).toHaveAttribute('data-focused-marble', 'marble-08')
    } finally {
      randSpy.mockRestore()
    }
  })

  it('initializes marble texture quality from ?marbleTex query param and exposes live Tuner toggle', () => {
    window.location.hash = '#/marbles?tuner=true&marbleTex=full'

    render(
      <RouterProvider>
        <ThemeProvider>
          <TunerProvider>
            <MarblesPage />
          </TunerProvider>
        </ThemeProvider>
      </RouterProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: /toggle parameter drawer/i }))
    expect(screen.getByRole('button', { name: 'full' })).toHaveClass('bg-[var(--theme-primary)]')
    expect(screen.getByRole('button', { name: '512px' })).not.toHaveClass('bg-[var(--theme-primary)]')

    fireEvent.click(screen.getByRole('button', { name: '512px' }))
    expect(screen.getByRole('button', { name: '512px' })).toHaveClass('bg-[var(--theme-primary)]')
  })
})
