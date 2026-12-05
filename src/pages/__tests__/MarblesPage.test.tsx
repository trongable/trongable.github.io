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
    expect(screen.getByRole('button', { name: 'convex' })).toHaveClass('bg-[var(--theme-primary)]')
    expect(screen.getByRole('slider', { name: 'Floor Lens Strength' })).toHaveValue('0.55')
    expect(screen.getByRole('slider', { name: 'Floor Lens Radius' })).toHaveValue('2.8')
    expect(screen.getByRole('slider', { name: 'Floor Gravity Well Strength' })).toHaveValue('4.5')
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
})
