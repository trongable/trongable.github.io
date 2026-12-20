import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { UiCatalogPage } from '../UiCatalogPage'
import { RouterProvider } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { SoundProvider } from '@/context/SoundContext'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { AngelContainerProvider } from '@/features/angel/AngelContainerContext'

vi.mock('@/features/scene/SceneContainer', () => ({
  SceneContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-catalog-scene">{children}</div>
  ),
}))

vi.mock('@/features/topologies/GeometryDispatcher', () => ({
  GeometryDispatcher: ({ mode }: { mode: string }) => (
    <div data-testid="mock-catalog-dispatcher" data-mode={mode} />
  ),
}))

describe('UiCatalogPage', () => {
  beforeEach(() => {
    window.location.hash = '#/ui-catalog'
  })

  const renderPage = () =>
    render(
      <RouterProvider>
        <ThemeProvider>
          <SoundProvider>
            <TunerProvider>
              <AngelContainerProvider>
                <UiCatalogPage />
              </AngelContainerProvider>
            </TunerProvider>
          </SoundProvider>
        </ThemeProvider>
      </RouterProvider>
    )

  it('renders all 9 catalog sections and the single return home button', () => {
    renderPage()

    expect(screen.getByTestId('ui-catalog-page')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Return home' })).toBeInTheDocument()
    expect(screen.getByText('1. Foundations')).toBeInTheDocument()
    expect(screen.getByText('2. Primitives & Tuner Shell')).toBeInTheDocument()
    expect(screen.getByText('3. Global Shell & Terminal')).toBeInTheDocument()
    expect(screen.getByText('4. Effects, Power & Audio')).toBeInTheDocument()
    expect(screen.getByText('5. Home (/)')).toBeInTheDocument()
    expect(screen.getByText('6. Gallery (/gallery)')).toBeInTheDocument()
    expect(screen.getByText('7. Marbles (/marbles)')).toBeInTheDocument()
    expect(screen.getByText('8. About (/about)')).toBeInTheDocument()
    expect(screen.getByText('9. Angel Builder (/angel)')).toBeInTheDocument()
  })

  it('toggles theme lock and displays power manager readout', () => {
    renderPage()

    const lockCheckbox = screen.getByRole('checkbox', { name: 'Lock theme' })
    expect(lockCheckbox).not.toBeChecked()
    fireEvent.click(lockCheckbox)
    expect(lockCheckbox).toBeChecked()

    const powerReadout = screen.getByTestId('catalog-power-readout')
    expect(powerReadout).toHaveTextContent('mode: standard')
    expect(powerReadout).toHaveTextContent('fps: native')
  })

  it('switches topology mode and navigates back home', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'trefoil' }))
    expect(screen.getByTestId('mock-catalog-dispatcher')).toHaveAttribute('data-mode', 'trefoil')
    expect(screen.getByText('Trefoil Knot')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Return home' }))
    expect(window.location.hash).toBe('#/?expanded=true')
  })

  it('fuses gallery filter chips and opens/closes the live theater overlay', () => {
    renderPage()

    const chipsContainer = screen.getByTestId('gallery-filter-chips')
    expect(chipsContainer).toHaveAttribute('data-fused', 'false')

    fireEvent.click(screen.getByTestId('gallery-filter-photography'))
    expect(chipsContainer).toHaveAttribute('data-fused', 'true')

    fireEvent.click(screen.getByTestId('gallery-filter-clear'))
    expect(chipsContainer).toHaveAttribute('data-fused', 'false')

    fireEvent.click(screen.getByTestId('catalog-launch-theater'))
    expect(screen.getByTestId('video-theater-overlay')).toBeInTheDocument()
  })

  it('toggles marbles bullet time overlay and angel customizer tabs', () => {
    renderPage()

    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveAttribute('data-state', 'entering')
    fireEvent.click(screen.getByTestId('catalog-toggle-bullet-time'))
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveAttribute('data-state', 'exiting')

    fireEvent.click(screen.getByTestId('tab-stage'))
    expect(screen.getByTestId('stage-crystal')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('tab-hair'))
    expect(screen.getByTestId('item-hair-long-bob')).toBeInTheDocument()
  })
})
