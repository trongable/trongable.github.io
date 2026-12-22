import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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

  afterEach(() => {
    vi.restoreAllMocks()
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

  it('renders all 6 streamlined catalog sections without subtitles or per-page tuner tabs', () => {
    renderPage()

    expect(screen.getByTestId('ui-catalog-page')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Return home' })).toBeInTheDocument()
    expect(screen.getByText('1. Themes')).toBeInTheDocument()
    expect(screen.getByText('2. Typography')).toBeInTheDocument()
    expect(screen.getByText('3. Core Components')).toBeInTheDocument()
    expect(screen.getByText('4. Effects')).toBeInTheDocument()
    expect(screen.getByText('5. Animations')).toBeInTheDocument()
    expect(screen.getByText('6. Geometry & Angel Container')).toBeInTheDocument()

    expect(screen.queryByText(/Complete reference of design tokens/i)).not.toBeInTheDocument()
    expect(screen.queryByText('TunerGalleryTab')).not.toBeInTheDocument()
    expect(screen.queryByText('TunerMarblesTab')).not.toBeInTheDocument()
    expect(screen.queryByText('TunerAboutTab')).not.toBeInTheDocument()
    expect(screen.queryByText('TunerVfxTab')).not.toBeInTheDocument()
    expect(screen.queryByText('TopologyParamControls')).not.toBeInTheDocument()
    expect(screen.queryByTestId('angel-customizer-panel')).not.toBeInTheDocument()
  })

  it('scrolls to sections via top jump pills without changing the hash route', () => {
    const originalScrollIntoView = Element.prototype.scrollIntoView
    const scrollIntoViewMock = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoViewMock

    try {
      renderPage()

      fireEvent.click(screen.getByRole('button', { name: '4 Effects' }))

      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1)
      expect(window.location.hash).toBe('#/ui-catalog')
      expect(screen.getByTestId('ui-catalog-page')).toBeInTheDocument()
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView
    }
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

  it('switches topology mode, angel container, and navigates back home', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'trefoil' }))
    expect(screen.getByTestId('mock-catalog-dispatcher')).toHaveAttribute('data-mode', 'trefoil')
    expect(screen.getByText('Trefoil Knot')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Return home' }))
    expect(window.location.hash).toBe('#/?expanded=true')
  })

  it('fuses gallery filter chips, opens live theater overlay, and toggles marbles bullet time', () => {
    renderPage()

    const chipsContainer = screen.getByTestId('gallery-filter-chips')
    expect(chipsContainer).toHaveAttribute('data-fused', 'false')

    fireEvent.click(screen.getByTestId('gallery-filter-photography'))
    expect(chipsContainer).toHaveAttribute('data-fused', 'true')

    fireEvent.click(screen.getByTestId('gallery-filter-clear'))
    expect(chipsContainer).toHaveAttribute('data-fused', 'false')

    fireEvent.click(screen.getByTestId('catalog-launch-theater'))
    expect(screen.getByTestId('video-theater-overlay')).toBeInTheDocument()

    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveAttribute('data-state', 'entering')
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveClass('terminal-enter', 'origin-top')
    fireEvent.click(screen.getByTestId('catalog-toggle-bullet-time'))
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveAttribute('data-state', 'exiting')
    expect(screen.getByTestId('marbles-bullet-time-badge')).toHaveClass('terminal-exit', 'origin-top')
  })
})
