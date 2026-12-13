import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { BismuthPage } from '@/pages/BismuthPage'
import { RouterProvider } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { LocationWatcher } from '@/testUtils/pageTestUtils'

describe('BismuthPage Component', () => {
  afterEach(() => {
    window.location.hash = ''
    vi.restoreAllMocks()
  })

  it('renders 3D scene, telemetry pill, action dock, vars drawer, and navigates home', () => {
    window.location.hash = '#/bismuth?seed=5150'

    render(
      <RouterProvider>
        <ThemeProvider>
          <LocationWatcher />
          <BismuthPage />
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('bismuth-page')).toBeInTheDocument()
    expect(screen.getByTestId('bismuth-scene-container')).toBeInTheDocument()
    expect(screen.getByTestId('r3f-canvas')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('bismuth')
    expect(screen.getByTestId('bismuth-seed-readout')).toHaveTextContent('#5150')

    // Vars drawer toggles open and exposes physical crystal parameters
    expect(screen.queryByTestId('bismuth-vars-drawer')).not.toBeInTheDocument()
    fireEvent.click(screen.getByTestId('bismuth-vars-toggle'))
    expect(screen.getByTestId('bismuth-vars-drawer')).toBeInTheDocument()

    const coolingSlider = screen.getByRole('slider', { name: 'cooling rate' })
    fireEvent.change(coolingSlider, { target: { value: '0.8' } })
    expect(coolingSlider).toHaveValue('0.8')

    // New piece generates a new random seed
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    fireEvent.click(screen.getByTestId('bismuth-new-piece-button'))
    expect(screen.getByTestId('bismuth-seed-readout')).toHaveTextContent('#5500')

    // Re-grow button stays functional
    fireEvent.click(screen.getByTestId('bismuth-regrow-button'))

    // Return home
    fireEvent.click(screen.getByRole('button', { name: /return home/i }))
    const watcher = screen.getByTestId('location-watcher')
    expect(watcher.getAttribute('data-search')).toContain('expanded=true')
  })

  it('freezes animations when ?paused=true and renders Bismuth Tuner when ?tuner=true', () => {
    window.location.hash = '#/bismuth?paused=true&tuner=true'

    render(
      <RouterProvider>
        <ThemeProvider>
          <TunerProvider>
            <BismuthPage />
          </TunerProvider>
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('bismuth-page')).toHaveAttribute('data-effects-paused', 'true')
    expect(screen.getByTestId('bismuth-stage-label')).toHaveTextContent('solid')
    expect(screen.getByTestId('geometry-tuner')).toBeInTheDocument()
    expect(screen.getByTestId('bismuth-scene-hud-pill')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /toggle parameter drawer/i }))
    expect(screen.getByTestId('bismuth-scene-tuner-tab')).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'Cooling Rate' })).toHaveValue('0.42')
    expect(screen.getByRole('slider', { name: 'Pull Temperature' })).toHaveValue('252')
    expect(screen.getByRole('slider', { name: 'Silver / Gold Base' })).toHaveValue('0.48')
  })
})
