import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GpuGlitchOverlay } from '@/features/effects/GpuGlitchOverlay'
import { GLITCH_MEMORY_IMAGES } from '@/features/effects/glitchGenerators'

describe('GpuGlitchOverlay Component', () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })
  it('renders nothing when inactive', () => {
    const { container } = render(<GpuGlitchOverlay isActive={false} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders randomized fullscreen artifact blocks and slices when active', () => {
    render(<GpuGlitchOverlay isActive={true} />)
    const overlay = screen.getByTestId('gpu-glitch-overlay')
    expect(overlay).toBeInTheDocument()

    // Ensure multiple blocks and slices are generated
    expect(overlay.children.length).toBeGreaterThan(3)
  })

  it('supports custom extended duration up to 3 seconds with progressive load-in', () => {
    render(<GpuGlitchOverlay isActive={true} duration={2800} />)
    const overlay = screen.getByTestId('gpu-glitch-overlay')
    expect(overlay).toBeInTheDocument()
    expect(overlay.children.length).toBeGreaterThan(3)
  })

  it('renders orthogonal blocky shape styling when active', () => {
    render(<GpuGlitchOverlay isActive={true} />)
    const overlay = screen.getByTestId('gpu-glitch-overlay')
    expect(overlay.style.width).toMatch(/%$/)
    expect(overlay.style.height).toMatch(/%$/)
  })

  it('renders a distorted memory image by default (100% chance)', () => {
    expect(GLITCH_MEMORY_IMAGES).toContain('/images/angel.png')
    render(<GpuGlitchOverlay isActive={true} />)
    const imgContainer = screen.getByTestId('glitch-memory-image')
    expect(imgContainer).toBeInTheDocument()
    const img = imgContainer.querySelector('img')
    expect(img).toBeInTheDocument()
    expect(GLITCH_MEMORY_IMAGES).toContain(img?.getAttribute('src'))
  })

  it('suppresses memory image when imageProbability is 0', () => {
    render(<GpuGlitchOverlay isActive={true} imageProbability={0} />)
    expect(screen.queryByTestId('glitch-memory-image')).not.toBeInTheDocument()
  })

  it('renders forced image when forceImage prop is provided', () => {
    render(<GpuGlitchOverlay isActive={true} forceImage="/custom-memory.jpg" />)
    const img = screen.getByTestId('glitch-memory-image').querySelector('img')
    expect(img?.getAttribute('src')).toBe('/custom-memory.jpg')
  })

  it('suppresses glitch rendering when prefers-reduced-motion is active', () => {
    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion: reduce'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
    window.matchMedia = matchMediaMock

    const { container } = render(<GpuGlitchOverlay isActive={true} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('constrains glitch vertically above the floor horizon when skyMaxYPercent is provided', () => {
    render(<GpuGlitchOverlay isActive={true} skyMaxYPercent={45} />)
    const overlay = screen.getByTestId('gpu-glitch-overlay')
    expect(overlay.style.top).toBe('0%')
    expect(overlay.style.height).toBe('45%')
    expect(screen.getByTestId('gpu-glitch-shape')).toBeInTheDocument()
  })

  it('applies an orthogonal evenodd clipPath excluding text and icons when excludeRectPercent is set', () => {
    render(
      <GpuGlitchOverlay
        isActive={true}
        excludeRectPercent={{ top: 20, left: 18, right: 82, bottom: 80 }}
      />
    )
    const overlay = screen.getByTestId('gpu-glitch-overlay')
    expect(overlay.style.clipPath).toContain('evenodd')
    expect(overlay.style.clipPath).toContain('18% 20%')
    expect(overlay.style.clipPath).toContain('82% 80%')
  })
})
