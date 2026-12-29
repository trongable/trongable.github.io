import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AngelPage } from '@/pages/AngelPage'
import { RouterProvider } from '@/routes/Router'
import { LocationWatcher } from '@/testUtils/pageTestUtils'
import { TunerProvider } from '@/features/tuner/TunerContext'
import {
  ANGEL_AVATAR_SCHEMA_STORAGE_KEY,
  ANGEL_AVATAR_SCHEMA_VERSION,
  ANGEL_AVATAR_STORAGE_KEY,
  DEFAULT_ANGEL_CONFIG,
} from '@/features/angel/data/angelCatalog'
import { encodeAngelConfig } from '@/features/angel/data/angelConfig'

vi.mock('@/features/angel/scene/AngelStudioCanvas', () => ({
  AngelStudioCanvas: ({
    config,
    focusPreset,
    isTurntableActive,
    canvasRef,
  }: {
    config: { hairId: string; topId: string; skinTone: string; containerStyle: string }
    focusPreset: string
    isTurntableActive: boolean
    canvasRef?: { current: HTMLCanvasElement | null }
  }) => {
    if (canvasRef && !canvasRef.current) {
      const el = document.createElement('canvas')
      el.toDataURL = vi.fn(() => 'data:image/png;base64,MOCKPNG')
      canvasRef.current = el
    }
    return (
      <div
        data-testid="angel-studio-canvas-mock"
        data-hair={config.hairId}
        data-top={config.topId}
        data-skin={config.skinTone}
        data-container={config.containerStyle}
        data-focus={focusPreset}
        data-spin={String(isTurntableActive)}
      />
    )
  },
}))

describe('AngelPage Component', () => {
  afterEach(() => {
    window.localStorage.clear()
    window.location.hash = ''
    vi.restoreAllMocks()
  })

  it('removes visible "angel builder" title (keeping sr-only heading) with zero sonny phrasing and navigates home', () => {
    window.location.hash = '#/angel'

    const { container } = render(
      <RouterProvider>
        <LocationWatcher />
        <AngelPage />
      </RouterProvider>
    )

    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent('angel builder')
    expect(heading).toHaveClass('sr-only')
    expect(container.textContent?.toLowerCase()).not.toContain('sonny')

    const canvas = screen.getByTestId('angel-studio-canvas-mock')
    expect(canvas.getAttribute('data-hair')).toBe('none')
    expect(canvas.getAttribute('data-top')).toBe('none')

    const backBtn = screen.getByRole('button', { name: /return home/i })
    fireEvent.click(backBtn)

    const watcher = screen.getByTestId('location-watcher')
    expect(watcher.getAttribute('data-search')).toContain('expanded=true')
  })

  it('allows switching wardrobe categories, focus, spin, randomize, reset, share, and save png', () => {
    window.location.hash = '#/angel'
    const origClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const writeTextMock = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    })

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      render(
        <RouterProvider>
          <AngelPage />
        </RouterProvider>
      )

      fireEvent.click(screen.getByTestId('tab-hair'))
      fireEvent.click(screen.getByTestId('item-hair-short-crop'))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-hair')).toBe('short-crop')
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-focus')).toBe('face')

      fireEvent.click(screen.getByTestId('tab-tops'))
      fireEvent.click(screen.getByTestId('item-tops-oversized-hoodie'))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-top')).toBe('oversized-hoodie')
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-focus')).toBe('torso')

      fireEvent.click(screen.getByTestId('tab-bottoms'))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-focus')).toBe('bottoms')

      fireEvent.click(screen.getByTestId('tab-footwear'))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-focus')).toBe('feet')

      fireEvent.click(screen.getByRole('button', { name: 'Full body view' }))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-focus')).toBe('full')

      fireEvent.click(screen.getByRole('button', { name: /spin off/i }))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-spin')).toBe('true')

      fireEvent.click(screen.getByRole('button', { name: 'share' }))
      expect(writeTextMock).toHaveBeenCalled()
      expect(window.location.hash).toContain('#/angel?a=')

      fireEvent.click(screen.getByRole('button', { name: 'save png' }))
      expect(clickSpy).toHaveBeenCalled()

      fireEvent.click(screen.getByRole('button', { name: 'random' }))
      fireEvent.click(screen.getByRole('button', { name: 'reset' }))
      fireEvent.click(screen.getByRole('button', { name: 'confirm reset' }))
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-hair')).toBe('none')
      expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-top')).toBe('none')
    } finally {
      clickSpy.mockRestore()
      if (origClipboard) {
        Object.defineProperty(navigator, 'clipboard', origClipboard)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('hydrates avatar state from URL query param ?a= or localStorage and renders Tuner when visible', () => {
    const encoded = encodeAngelConfig({
      ...DEFAULT_ANGEL_CONFIG,
      hairId: 'long-bob',
      topId: 'graphic-tee',
    })
    window.location.hash = `#/angel?a=${encoded}`

    const { unmount } = render(
      <RouterProvider>
        <TunerProvider>
          <AngelPage />
        </TunerProvider>
      </RouterProvider>
    )

    const canvas = screen.getByTestId('angel-studio-canvas-mock')
    expect(canvas.getAttribute('data-hair')).toBe('long-bob')
    expect(canvas.getAttribute('data-top')).toBe('graphic-tee')
    unmount()

    // Fallback to localStorage when ?a= is absent, with ?tuner=true (simulate legacy unversioned entry)
    window.localStorage.removeItem(ANGEL_AVATAR_SCHEMA_STORAGE_KEY)
    window.localStorage.setItem(
      ANGEL_AVATAR_STORAGE_KEY,
      encodeAngelConfig({ ...DEFAULT_ANGEL_CONFIG, hairId: 'short-crop', containerStyle: 'none' })
    )
    window.location.hash = '#/angel?tuner=true'

    render(
      <RouterProvider>
        <TunerProvider>
          <AngelPage />
        </TunerProvider>
      </RouterProvider>
    )

    expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-hair')).toBe('short-crop')
    // Legacy pre-pedestal localStorage entry migrates cleanly to pedestal
    expect(screen.getByTestId('angel-studio-canvas-mock').getAttribute('data-container')).toBe('pedestal')
    expect(window.localStorage.getItem(ANGEL_AVATAR_SCHEMA_STORAGE_KEY)).toBe(ANGEL_AVATAR_SCHEMA_VERSION)
    expect(screen.getByTestId('geometry-tuner')).toBeInTheDocument()
    expect(screen.getByTestId('angel-scene-hud-pill')).toBeInTheDocument()
    expect(screen.queryByTestId('animation-pause-button')).not.toBeInTheDocument()

    // Customizer panel clears the floating Tuner pill and blurs sidebars + panel when drawer opens
    const panel = screen.getByTestId('angel-customizer-panel')
    const leftRail = screen.getByTestId('angel-left-sidebar')
    const rightRail = screen.getByTestId('angel-right-sidebar')
    expect(panel.className).toContain('md:max-h-[var(--panel-max-h)]')
    expect(panel.style.getPropertyValue('--panel-max-h')).toBe('calc(100dvh - 172px)')
    expect(leftRail.className).toContain('top-[60px]')
    expect(rightRail.className).toContain('top-[60px]')
    expect(panel).not.toHaveAttribute('data-blurred')
    expect(leftRail).not.toHaveAttribute('data-blurred')
    expect(rightRail).not.toHaveAttribute('data-blurred')

    fireEvent.click(screen.getByLabelText('Toggle parameter drawer'))
    expect(panel).toHaveAttribute('data-blurred', 'true')
    expect(leftRail).toHaveAttribute('data-blurred', 'true')
    expect(rightRail).toHaveAttribute('data-blurred', 'true')
    expect(screen.getByTestId('angel-studio-tuner-tab')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '3D Topologies' })).not.toBeInTheDocument()

    // Stage enclosure selection updates AngelStudioCanvas config.containerStyle directly
    fireEvent.click(screen.getByRole('button', { name: 'Stage enclosure: capsule' }))
    expect(screen.getByTestId('angel-studio-canvas-mock')).toHaveAttribute('data-container', 'capsule')
    fireEvent.click(screen.getByRole('button', { name: 'Stage enclosure: diorama' }))
    expect(screen.getByTestId('angel-studio-canvas-mock')).toHaveAttribute('data-container', 'diorama')

    // Switch to Theme & Power tab, pick sunset landscape palette & pastel sky backdrop
    fireEvent.click(screen.getByRole('button', { name: 'Theme & Power' }))
    expect(screen.getByTestId('angel-landscape-gradient-bar')).toBeInTheDocument()
    expect(screen.getByTestId('angel-theme-sunset').className).toContain('justify-start')
    fireEvent.click(screen.getByTestId('angel-theme-sunset'))
    expect(screen.getByTestId('angel-page')).toHaveAttribute('data-angel-theme', 'sunset')
    expect(document.documentElement.style.getPropertyValue('--theme-primary')).toBe('#f5b2a4')
    expect(document.documentElement.style.getPropertyValue('--theme-secondary')).toBe('#f8d89c')
    expect(document.documentElement.style.getPropertyValue('--theme-tertiary')).toBe('#eab0d4')

    fireEvent.click(screen.getByRole('button', { name: 'Backdrop mode: pastel sky' }))
    expect(screen.getByTestId('angel-page')).toHaveAttribute('data-angel-backdrop', 'pastel')
    expect(document.documentElement.dataset.angelBackdrop).toBe('pastel')
    expect(document.documentElement.dataset.angelHud).toBe('themed')
    expect(document.documentElement.style.getPropertyValue('--angel-hud-surface')).toContain('0.75')

    // Toggle HUD surface back to dark gray/black and confirm CSS vars update
    fireEvent.click(screen.getByRole('button', { name: 'HUD surface: dark' }))
    expect(screen.getByTestId('angel-page')).toHaveAttribute('data-angel-hud', 'dark')
    expect(document.documentElement.dataset.angelHud).toBe('dark')
    expect(document.documentElement.style.getPropertyValue('--angel-hud-surface')).toBe(
      'rgba(19, 18, 23, 0.75)'
    )

    // Closing drawer unblurs customizer panel
    fireEvent.click(screen.getByLabelText('Close tuner'))
    expect(panel).not.toHaveAttribute('data-blurred')

    fireEvent.click(screen.getByLabelText('Hide tuner menu'))
  })

  it('restores global theme CSS variables when unmounting AngelPage', () => {
    document.documentElement.style.setProperty('--theme-primary', '#e2f872')
    document.documentElement.style.setProperty('--theme-highlight', '#f5ff9e')
    window.location.hash = '#/angel'

    const { unmount } = render(
      <RouterProvider>
        <TunerProvider>
          <AngelPage />
        </TunerProvider>
      </RouterProvider>
    )

    expect(document.documentElement.style.getPropertyValue('--theme-primary')).toBe('#f5bed4')
    expect(document.documentElement.dataset.angelBackdrop).toBe('pastel')
    expect(screen.getByTestId('angel-studio-canvas-mock')).toHaveAttribute('data-container', 'pedestal')
    unmount()
    expect(document.documentElement.style.getPropertyValue('--theme-primary')).toBe('#e2f872')
    expect(document.documentElement.style.getPropertyValue('--theme-secondary')).toBe('')
    expect(document.documentElement.style.getPropertyValue('--theme-tertiary')).toBe('')
    expect(document.documentElement.style.getPropertyValue('--angel-hud-surface')).toBe('')
    expect(document.documentElement.dataset.angelBackdrop).toBeUndefined()
    expect(document.documentElement.dataset.angelHud).toBeUndefined()
  })
})
