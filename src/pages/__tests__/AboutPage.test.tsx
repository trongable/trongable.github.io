import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { AboutPage } from '../AboutPage'
import { RouterProvider, useRouter } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { computeBioStats } from '@/features/about/data/aboutData'

const LocationWatcher = () => {
  const { currentPath, search } = useRouter()
  return <div data-testid="location-watcher" data-path={currentPath} data-search={search} />
}

describe('AboutPage Component', () => {
  afterEach(() => {
    window.location.hash = ''
    vi.useRealTimers()
  })

  it('renders heading, gravitational bio text, radial lensing scene, dc-hardcore.com link, social links, and navigates home', () => {
    window.location.hash = '#/about'

    render(
      <RouterProvider>
        <ThemeProvider>
          <LocationWatcher />
          <AboutPage />
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('about-page')).toBeInTheDocument()
    expect(screen.getByTestId('about-scene-container')).toBeInTheDocument()
    expect(screen.getByTestId('r3f-canvas')).toBeInTheDocument()
    expect(screen.getByTestId('gravitational-bio-text')).toBeInTheDocument()
    expect(screen.queryByTestId('marbles-marble-cascade')).not.toBeInTheDocument()
    expect(screen.queryByTestId('marbles-mesh-floor')).not.toBeInTheDocument()
    expect(screen.queryByTestId('marbles-skatepark-arena')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('about')

    const { totalYears, proYears } = computeBioStats()
    const bioArticle = screen.getByRole('article', { name: 'Bio' })
    expect(bioArticle.textContent).toContain(`${totalYears} years total and ${proYears} years by trade`)
    expect(bioArticle.textContent).toContain('professionally building usable software')

    const dchcLink = screen.getByRole('link', { name: 'dc-hardcore.com' })
    expect(dchcLink).toHaveAttribute('href', 'https://dc-hardcore.com')

    expect(screen.getByRole('link', { name: 'linkedin' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/trong-nguyen-77b60544/'
    )
    expect(screen.getByRole('link', { name: 'instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/trongable/'
    )
    expect(screen.getByRole('link', { name: 'github' })).toHaveAttribute(
      'href',
      'https://github.com/trongable'
    )

    const backBtn = screen.getByRole('button', { name: /return home/i })
    fireEvent.click(backBtn)

    const watcher = screen.getByTestId('location-watcher')
    expect(watcher.getAttribute('data-search')).toContain('expanded=true')
  })

  it('freezes animations when ?paused=true and renders About Tuner when ?tuner=true', () => {
    window.location.hash = '#/about?paused=true&tuner=true'

    render(
      <RouterProvider>
        <ThemeProvider>
          <TunerProvider>
            <AboutPage />
          </TunerProvider>
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('about-page')).toHaveAttribute('data-effects-paused', 'true')
    expect(screen.getByTestId('geometry-tuner')).toBeInTheDocument()
    expect(screen.getByTestId('about-scene-hud-pill')).toBeInTheDocument()

    // Open the page-specific About Tuner drawer
    fireEvent.click(screen.getByRole('button', { name: /toggle parameter drawer/i }))
    expect(screen.getByTestId('about-scene-tuner-tab')).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'Swell Bulge' })).toHaveValue('0.9')
    expect(screen.getByRole('slider', { name: 'Swell Radius' })).toHaveValue('0.4')
    expect(screen.getByRole('slider', { name: 'Radial Lensing' })).toHaveValue('0.105')
    expect(screen.getByRole('slider', { name: 'Swell Ring Glow' })).toHaveValue('0')
    expect(screen.getByRole('slider', { name: 'Core Backdrop Glow' })).toHaveValue('0')
    expect(screen.getByRole('slider', { name: 'Text Edge Sharpness' })).toHaveValue('0.9')

    fireEvent.click(screen.getByRole('button', { name: /hide tuner menu/i }))
    expect(screen.queryByTestId('geometry-tuner')).not.toBeInTheDocument()
  })

  it('renders orthogonal sky-only GpuGlitchOverlay excluding bio text & icons when glitch fires', () => {
    vi.useFakeTimers()
    const randSpy = vi.spyOn(Math, 'random').mockReturnValue(0.5)
    window.location.hash = '#/about'

    try {
      render(
        <RouterProvider>
          <ThemeProvider>
            <AboutPage />
          </ThemeProvider>
        </RouterProvider>
      )

      expect(screen.queryByTestId('gpu-glitch-overlay')).not.toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(8500)
      })

      const overlay = screen.getByTestId('gpu-glitch-overlay')
      expect(overlay).toBeInTheDocument()
      expect(overlay.style.clipPath).toContain('evenodd')
    } finally {
      randSpy.mockRestore()
    }
  })
})
