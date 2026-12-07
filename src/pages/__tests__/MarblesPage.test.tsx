import React from 'react'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MarblesPage } from '../MarblesPage'
import { RouterProvider, useRouter } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { TunerProvider } from '@/features/tuner/TunerContext'

const LocationWatcher = () => {
  const { currentPath, search } = useRouter()
  return <div data-testid="location-watcher" data-path={currentPath} data-search={search} />
}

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

    // Wheel zoom-in / pinch-out spawns procedural skatepark arena with 4 cardinal center pads
    fireEvent.wheel(screen.getByTestId('marbles-scene-container'), { deltaY: -60 })
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-north')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-south')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-east')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-west')).toBeInTheDocument()

    // Wheel zoom-out / pinch-in keeps skatepark active below while returning camera
    fireEvent.wheel(screen.getByTestId('marbles-scene-container'), { deltaY: 60 })
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()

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

  it('starts Marble Mayhem after clicking any 3 marbles', () => {
    window.location.hash = '#/marbles'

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

    fireEvent.pointerDown(marble1)
    fireEvent.pointerDown(marble1)
    expect(screen.queryByTestId('marbles-skatepark-arena')).not.toBeInTheDocument()

    fireEvent.pointerDown(marble2)
    expect(screen.getByTestId('marbles-skatepark-arena')).toBeInTheDocument()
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

  it('enters 3rd-person POV on marble click during mayhem mode, toggles bullet time on same marble, switches marbles, and exits', () => {
    window.location.hash = '#/marbles?random=false'

    render(
      <React.StrictMode>
        <RouterProvider>
          <ThemeProvider>
            <MarblesPage />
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

    // Tap marble 1 via pointerDown -> pointerUp during mayhem -> enters 3rd-person POV
    fireEvent.pointerDown(marble1, { clientX: 200, clientY: 200 })
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200 })
    expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-01')
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()

    // Click same marble 1 again under StrictMode -> activates bullet time (must not double-toggle back off)
    fireEvent.pointerDown(marble1, { clientX: 200, clientY: 200 })
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200 })
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveTextContent('bullet time')

    // Click another marble 2 -> smoothly transitions POV to marble-02
    fireEvent.click(marble2)
    expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-02')

    // Click marble 2 again -> toggles bullet time off
    fireEvent.click(marble2)
    expect(screen.queryByTestId('marbles-bullet-time-badge')).not.toBeInTheDocument()

    // Left/Right arrows inside POV pill cycle through marbles (including wrap-around)
    fireEvent.click(screen.getByRole('button', { name: 'Next marble POV' }))
    expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-03')

    fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
    expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-01')

    fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
    expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-14')

    // Missing a marble / clicking empty canvas does NOT exit POV mode
    const canvas = screen.getByTestId('r3f-canvas')
    fireEvent.click(canvas)
    expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-14')

    // Exit POV via Escape key
    fireEvent.keyDown(window, { key: 'Escape' })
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
      expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-08')

      fireEvent.click(screen.getByRole('button', { name: 'Next marble POV' }))
      expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-09')

      fireEvent.click(screen.getByRole('button', { name: 'Next marble POV' }))
      expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-10')

      fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
      fireEvent.click(screen.getByRole('button', { name: 'Previous marble POV' }))
      expect(screen.getByTestId('marbles-pov-hud')).toHaveTextContent('pov · marble-08')
    } finally {
      randSpy.mockRestore()
    }
  })
})
