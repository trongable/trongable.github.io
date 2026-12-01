import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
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
  })

  it('renders heading, 3D scene, computed bio, dc-hardcore.com link, social links, and navigates home', () => {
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
    expect(screen.queryByTestId('about-glitch-field')).not.toBeInTheDocument()
    expect(screen.queryByTestId('about-skatepark-arena')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('about')

    // Wheel zoom-in / pinch-out spawns procedural skatepark arena with 4 cardinal center pads
    fireEvent.wheel(screen.getByTestId('about-scene-container'), { deltaY: -60 })
    expect(screen.getByTestId('about-skatepark-arena')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-north')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-south')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-east')).toBeInTheDocument()
    expect(screen.getByTestId('pad-center-west')).toBeInTheDocument()

    // Wheel zoom-out / pinch-in restores bio text while keeping skatepark mayhem active below
    fireEvent.wheel(screen.getByTestId('about-scene-container'), { deltaY: 60 })
    expect(screen.getByTestId('about-skatepark-arena')).toBeInTheDocument()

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

  it('freezes animations when ?paused=true and renders Tuner when ?tuner=true', () => {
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

  it('starts Marble Mayhem after clicking any 3 marbles and keeps skatepark active when pinching back in', () => {
    window.location.hash = '#/about'

    render(
      <RouterProvider>
        <ThemeProvider>
          <AboutPage />
        </ThemeProvider>
      </RouterProvider>
    )

    expect(screen.queryByTestId('about-skatepark-arena')).not.toBeInTheDocument()

    const marble1 = screen.getByTestId('about-marble-marble-01')
    const marble2 = screen.getByTestId('about-marble-marble-02')

    fireEvent.pointerDown(marble1)
    fireEvent.pointerDown(marble1)
    expect(screen.queryByTestId('about-skatepark-arena')).not.toBeInTheDocument()

    fireEvent.pointerDown(marble2)
    expect(screen.getByTestId('about-skatepark-arena')).toBeInTheDocument()

    // Pinch back in restores text while keeping skatepark active behind the feathered backdrop
    fireEvent.wheel(screen.getByTestId('about-scene-container'), { deltaY: 60 })
    expect(screen.getByTestId('about-skatepark-arena')).toBeInTheDocument()
    expect(screen.getByTestId('gravitational-bio-text')).toBeInTheDocument()
  })
})
