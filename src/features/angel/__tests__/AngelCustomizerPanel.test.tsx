import React, { useState } from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AngelCustomizerPanel } from '@/features/angel/components/AngelCustomizerPanel'
import { AngelHudSidebars } from '@/features/angel/components/AngelHudSidebars'
import { DEFAULT_ANGEL_CONFIG, AngelAvatarConfig } from '@/features/angel/data/angelCatalog'
import {
  TAB_FOCUS_MAP,
  type CustomizeTabCategory,
} from '@/features/angel/data/angelStudioTabs'

function renderStudioHud(
  initial: AngelAvatarConfig = DEFAULT_ANGEL_CONFIG,
  options?: {
    initialTab?: CustomizeTabCategory
    initialCollapsed?: boolean
    isTunerVisible?: boolean
    isBlurred?: boolean
  }
) {
  const onChange = vi.fn()
  const onReset = vi.fn()
  const onRandomize = vi.fn()
  const onCopyLink = vi.fn()
  const onSavePng = vi.fn()
  const onFocusChange = vi.fn()
  const onToggleTurntable = vi.fn()
  const onAngelThemeChange = vi.fn()
  const onAngelCustomColorChange = vi.fn()

  const Harness: React.FC = () => {
    const [activeTab, setActiveTab] = useState<CustomizeTabCategory>(
      options?.initialTab ?? 'body'
    )
    const [isCollapsed, setIsCollapsed] = useState(options?.initialCollapsed ?? false)

    const handleSelectTab = (tab: CustomizeTabCategory) => {
      if (tab === activeTab) {
        const nextCollapsed = !isCollapsed
        setIsCollapsed(nextCollapsed)
        onFocusChange(nextCollapsed ? 'full' : TAB_FOCUS_MAP[tab])
      } else {
        setActiveTab(tab)
        setIsCollapsed(false)
        onFocusChange(TAB_FOCUS_MAP[tab])
      }
    }

    return (
      <>
        <AngelHudSidebars
          activeTab={activeTab}
          isSheetCollapsed={isCollapsed}
          onSelectTab={handleSelectTab}
          focusPreset="full"
          onFocusChange={onFocusChange}
          isTurntableActive={false}
          onToggleTurntable={onToggleTurntable}
          onRandomize={onRandomize}
          onReset={onReset}
          onCopyLink={onCopyLink}
          onSavePng={onSavePng}
          copiedLink={false}
          isBlurred={options?.isBlurred}
        />
        <AngelCustomizerPanel
          activeTab={activeTab}
          config={initial}
          onChange={onChange}
          onFocusChange={onFocusChange}
          angelThemeId="blossom"
          activeThemePrimaryHex="#f5bed4"
          onAngelThemeChange={onAngelThemeChange}
          onAngelCustomColorChange={onAngelCustomColorChange}
          isCollapsed={isCollapsed}
          onToggleCollapsed={() => setIsCollapsed((prev) => !prev)}
          onSetCollapsed={setIsCollapsed}
          isTunerVisible={options?.isTunerVisible}
          isBlurred={options?.isBlurred}
        />
      </>
    )
  }

  const utils = render(<Harness />)

  return {
    ...utils,
    onChange,
    onReset,
    onRandomize,
    onCopyLink,
    onSavePng,
    onFocusChange,
    onToggleTurntable,
    onAngelThemeChange,
    onAngelCustomColorChange,
  }
}

describe('AngelCustomizerPanel & AngelHudSidebars', () => {
  it('handles body controls with realistic eye & white-first wing colors and animates active tab label only', () => {
    const { onChange, onFocusChange } = renderStudioHud()

    // Active tab ("body") expands its label wrapper and title-bar width on desktop
    const bodyTab = screen.getByTestId('tab-body')
    const hairTab = screen.getByTestId('tab-hair')
    expect(bodyTab.querySelector('span')?.className).toContain('grid-cols-[1fr]')
    expect(bodyTab.querySelector('span')?.className).toContain('opacity-100')
    expect(bodyTab.className).toContain('md:w-[20.5rem]')
    expect(bodyTab.className).toContain('lg:w-[22.5rem]')
    expect(bodyTab.className).toContain('backdrop-blur-md')
    expect(bodyTab.className).toContain('border-[var(--angel-title-border)]')
    expect(hairTab.querySelector('span')?.className).toContain('grid-cols-[0fr]')
    expect(hairTab.querySelector('span')?.className).toContain('opacity-0')
    expect(hairTab.className).not.toContain('md:w-[20.5rem]')

    expect(screen.queryByRole('button', { name: /mint vinyl/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /lilac vinyl/i })).not.toBeInTheDocument()
    expect(screen.queryByTestId('tab-stage')).not.toBeInTheDocument()

    // Eye color uses realistic human colors, not neon palette
    expect(screen.queryByRole('button', { name: 'Select color #e2f872' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Select color #eb6b34' })).not.toBeInTheDocument()

    // Wing color starts with white (#faf8f5)
    const wingLabel = screen.getByText('wing color')
    const wingSwatches = wingLabel.closest('div')?.parentElement?.querySelectorAll('button')
    expect(wingSwatches?.[0]).toHaveAttribute('aria-label', 'Select color #faf8f5')

    // Mobile sub-pills inside body keep each section compact while desktop shows all 3
    expect(screen.getByTestId('body-section-skin').className).toContain('block')
    expect(screen.getByTestId('body-section-face').className).toContain('hidden')
    expect(screen.getByTestId('body-section-face').className).toContain('md:block')
    expect(screen.getByTestId('body-section-wings').className).toContain('hidden')

    fireEvent.click(screen.getByTestId('body-subtab-face'))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')
    expect(screen.getByTestId('body-section-face').className).toContain('block')
    expect(screen.getByTestId('body-section-skin').className).toContain('hidden')

    fireEvent.click(screen.getByTestId('body-subtab-wings'))
    expect(onFocusChange).toHaveBeenLastCalledWith('wings')
    expect(screen.getByTestId('body-section-wings').className).toContain('block')

    fireEvent.click(screen.getByTestId('body-subtab-skin'))
    expect(onFocusChange).toHaveBeenLastCalledWith('full')

    fireEvent.click(screen.getByRole('button', { name: 'Skin tone porcelain' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ skinTone: '#f7dfd0' }))
    expect(onFocusChange).toHaveBeenLastCalledWith('full')

    fireEvent.click(screen.getByRole('button', { name: 'Skin tone deep umber' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ skinTone: '#4b2b1b' }))

    fireEvent.change(screen.getByLabelText('Custom skin tone'), { target: { value: '#abcdef' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ skinTone: '#abcdef' }))

    fireEvent.click(screen.getByRole('button', { name: 'starlight' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ eyeStyle: 'starlight' }))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')

    fireEvent.click(screen.getByRole('button', { name: 'soft pout' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ mouthStyle: 'pout' }))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')

    fireEvent.change(screen.getByLabelText('Cheek blush intensity'), { target: { value: '0.25' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ blushIntensity: 0.25 }))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')

    fireEvent.click(screen.getByRole('button', { name: /freckles:/i }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ freckles: true }))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')

    fireEvent.click(screen.getByRole('button', { name: /wings:/i }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ wingsEnabled: false }))
    expect(onFocusChange).toHaveBeenLastCalledWith('wings')

    fireEvent.click(screen.getByRole('button', { name: 'Select color #4a789c' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ eyeColor: '#4a789c' }))

    fireEvent.change(screen.getByLabelText('Custom wing color'), { target: { value: '#123456' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ wingColor: '#123456' }))
    expect(onFocusChange).toHaveBeenLastCalledWith('wings')
  })

  it('switches across all 6 wardrobe tabs (no stage tab) and auto-focuses matching regions', () => {
    const dressedConfig: AngelAvatarConfig = {
      ...DEFAULT_ANGEL_CONFIG,
      hairId: 'short-crop',
      accessoryIds: ['halo'],
      topId: 'oversized-hoodie',
      bottomId: 'cargo-pants',
      footwearId: 'sneakers',
    }
    const { onChange, onFocusChange, onAngelThemeChange, onAngelCustomColorChange } =
      renderStudioHud(dressedConfig)

    expect(screen.queryByTestId('tab-stage')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('tab-hair'))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')
    expect(screen.getByTestId('tab-hair').querySelector('span')?.className).toContain('grid-cols-[1fr]')
    expect(screen.getByTestId('tab-body').querySelector('span')?.className).toContain('grid-cols-[0fr]')
    fireEvent.click(screen.getByTestId('item-hair-long-bob'))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ hairId: 'long-bob' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select color #e6be78' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ hairColor: '#e6be78' }))

    fireEvent.click(screen.getByTestId('tab-accessories'))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')
    fireEvent.click(screen.getByTestId('item-accessories-round-glasses'))
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ accessoryIds: ['halo', 'round-glasses'] })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Select color #e4e8f0' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ accessoryColor: '#e4e8f0' }))

    fireEvent.click(screen.getByTestId('tab-tops'))
    expect(onFocusChange).toHaveBeenLastCalledWith('torso')
    fireEvent.click(screen.getByTestId('item-tops-graphic-tee'))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ topId: 'graphic-tee' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select color #9ecbf2' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ topColor: '#9ecbf2' }))

    fireEvent.click(screen.getByTestId('tab-bottoms'))
    expect(onFocusChange).toHaveBeenLastCalledWith('bottoms')
    fireEvent.click(screen.getByTestId('item-bottoms-athletic-shorts'))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ bottomId: 'athletic-shorts' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select color #424a68' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ bottomColor: '#424a68' }))

    fireEvent.click(screen.getByTestId('tab-footwear'))
    expect(onFocusChange).toHaveBeenLastCalledWith('feet')
    fireEvent.click(screen.getByTestId('item-footwear-slides'))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ footwearId: 'slides' }))
    fireEvent.click(screen.getByRole('button', { name: 'Select color #f4f4f6' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ footwearColor: '#f4f4f6' }))

    // Switch to 7th right-rail tab ("palette") and verify left-aligned buttons + custom picker
    fireEvent.click(screen.getByTestId('tab-theme'))
    expect(onFocusChange).toHaveBeenLastCalledWith('full')
    expect(screen.getByTestId('angel-customizer-panel').style.getPropertyValue('--panel-top')).toBe(
      '336px'
    )
    const sunsetBtn = screen.getByTestId('palette-theme-sunset')
    expect(sunsetBtn.className).toContain('!justify-start')
    fireEvent.click(sunsetBtn)
    expect(onAngelThemeChange).toHaveBeenCalledWith('sunset')
    fireEvent.change(screen.getByLabelText('Custom landscape palette color'), {
      target: { value: '#aabbcc' },
    })
    expect(onAngelCustomColorChange).toHaveBeenCalledWith('#aabbcc')
  })

  it('triggers icon-only left rail view and studio actions', () => {
    const {
      onFocusChange,
      onToggleTurntable,
      onRandomize,
      onReset,
      onCopyLink,
      onSavePng,
    } = renderStudioHud()

    const leftRail = screen.getByTestId('angel-left-sidebar')
    expect(leftRail.textContent).toBe('reset?')

    fireEvent.click(screen.getByRole('button', { name: 'Full body view' }))
    expect(onFocusChange).toHaveBeenCalledWith('full')

    fireEvent.click(screen.getByRole('button', { name: 'spin off' }))
    expect(onToggleTurntable).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'random' }))
    expect(onRandomize).toHaveBeenCalledTimes(1)

    // First click arms inline confirmation without resetting
    const resetBtn = screen.getByRole('button', { name: 'reset' })
    fireEvent.click(resetBtn)
    expect(onReset).not.toHaveBeenCalled()
    expect(resetBtn).toHaveAttribute('data-confirming', 'true')
    expect(resetBtn).toHaveAttribute('aria-label', 'confirm reset')

    // Second click executes reset and disarms
    fireEvent.click(resetBtn)
    expect(onReset).toHaveBeenCalledTimes(1)
    expect(resetBtn).not.toHaveAttribute('data-confirming')

    fireEvent.click(screen.getByRole('button', { name: 'share' }))
    expect(onCopyLink).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'save png' }))
    expect(onSavePng).toHaveBeenCalledTimes(1)
  })

  it('collapses and expands mobile sheet via active tab tap, drag handle tap, and pointer drag', () => {
    const { onFocusChange } = renderStudioHud()

    const panel = screen.getByTestId('angel-customizer-panel')
    const handle = screen.getByTestId('customizer-drag-handle')
    const title = screen.getByTestId('customizer-sheet-title')

    expect(panel).not.toHaveAttribute('data-collapsed')
    expect(panel.className).toContain('h-auto')
    expect(panel.className).toContain('max-h-[min(36dvh,calc(100dvh-22.5rem))]')
    expect(panel.style.getPropertyValue('--sheet-ty')).toBe('0px')
    expect(panel.style.getPropertyValue('--panel-top')).toBe('96px')
    expect(title).toHaveTextContent('body')
    expect(title.querySelector('svg')).not.toBeNull()
    expect(handle.className).toContain('h-4')
    expect(handle).toHaveAttribute('aria-expanded', 'true')

    // Tapping the active tab slides the sheet closed via GPU translateY,
    // collapses its rail button to icon-only, and resets view to full body
    fireEvent.click(screen.getByTestId('tab-body'))
    expect(panel).toHaveAttribute('data-collapsed', 'true')
    expect(panel.style.getPropertyValue('--sheet-ty')).toBe('calc(100% - 16px)')
    expect(panel.className).toContain('md:opacity-0')
    expect(panel.className).toContain('md:pointer-events-none')
    expect(screen.getByTestId('tab-body')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByTestId('tab-body').querySelector('span')?.className).toContain('grid-cols-[0fr]')
    expect(handle).toHaveAttribute('aria-expanded', 'false')
    expect(onFocusChange).toHaveBeenLastCalledWith('full')

    // Tapping a different tab slides it open, updates mobile title, and aligns desktop --panel-top with row index 1 (hair)
    fireEvent.click(screen.getByTestId('tab-hair'))
    expect(panel).not.toHaveAttribute('data-collapsed')
    expect(panel.style.getPropertyValue('--sheet-ty')).toBe('0px')
    expect(panel.className).toContain('md:opacity-100')
    expect(title).toHaveTextContent('hair')
    expect(panel.style.getPropertyValue('--panel-top')).toBe('136px')
    expect(onFocusChange).toHaveBeenLastCalledWith('face')

    // Tapping the active hair tab collapses it and resets camera focus back to full body
    fireEvent.click(screen.getByTestId('tab-hair'))
    expect(panel).toHaveAttribute('data-collapsed', 'true')
    expect(onFocusChange).toHaveBeenLastCalledWith('full')

    // Tapping the drag handle re-expands it, then collapses it again
    fireEvent.click(handle)
    expect(panel).not.toHaveAttribute('data-collapsed')
    fireEvent.click(handle)
    expect(panel).toHaveAttribute('data-collapsed', 'true')

    // Dragging handle upward snaps sheet open
    fireEvent.pointerDown(handle, { pointerId: 1, clientY: 500 })
    fireEvent.pointerMove(handle, { pointerId: 1, clientY: 380 })
    fireEvent.pointerUp(handle, { pointerId: 1, clientY: 380 })
    expect(panel).not.toHaveAttribute('data-collapsed')

    // Dragging handle downward snaps sheet collapsed
    fireEvent.pointerDown(handle, { pointerId: 2, clientY: 400 })
    fireEvent.pointerMove(handle, { pointerId: 2, clientY: 520 })
    fireEvent.pointerUp(handle, { pointerId: 2, clientY: 520 })
    expect(panel).toHaveAttribute('data-collapsed', 'true')
  })

  it('adds Tuner pill clearance when isTunerVisible is true and blurs/dims sidebars and panel when isBlurred is true', () => {
    const basePanelProps = {
      activeTab: 'body' as const,
      config: DEFAULT_ANGEL_CONFIG,
      onChange: vi.fn(),
      onFocusChange: vi.fn(),
    }
    const baseSidebarProps = {
      activeTab: 'body' as const,
      onSelectTab: vi.fn(),
      focusPreset: 'full' as const,
      onFocusChange: vi.fn(),
      isTurntableActive: false,
      onToggleTurntable: vi.fn(),
      onRandomize: vi.fn(),
      onReset: vi.fn(),
      onCopyLink: vi.fn(),
      onSavePng: vi.fn(),
      copiedLink: false,
    }

    const { rerender } = render(
      <>
        <AngelHudSidebars {...baseSidebarProps} />
        <AngelCustomizerPanel {...basePanelProps} />
      </>
    )
    const panel = screen.getByTestId('angel-customizer-panel')
    const leftRail = screen.getByTestId('angel-left-sidebar')
    const rightRail = screen.getByTestId('angel-right-sidebar')

    expect(panel.className).toContain('md:top-[var(--panel-top)]')
    expect(panel.className).toContain('md:max-h-[var(--panel-max-h)]')
    expect(panel.className).toContain('md:right-[60px]')
    expect(panel.style.getPropertyValue('--panel-max-h')).toBe('calc(100dvh - 120px)')
    expect(panel.className).not.toContain('md:bottom-')
    expect(leftRail.className).toContain('top-[60px]')
    expect(rightRail.className).toContain('top-[60px]')
    expect(panel).not.toHaveAttribute('data-blurred')
    expect(leftRail).not.toHaveAttribute('data-blurred')
    expect(rightRail).not.toHaveAttribute('data-blurred')

    rerender(
      <>
        <AngelHudSidebars {...baseSidebarProps} isBlurred={true} />
        <AngelCustomizerPanel {...basePanelProps} isTunerVisible={true} isBlurred={true} />
      </>
    )
    expect(panel.className).toContain('max-h-[min(34dvh,calc(100dvh-26rem))]')
    expect(panel.style.getPropertyValue('--panel-max-h')).toBe('calc(100dvh - 172px)')
    expect(screen.getByTestId('angel-customizer-wrapper').className).toContain('bottom-14')
    expect(panel).toHaveAttribute('data-blurred', 'true')
    expect(leftRail).toHaveAttribute('data-blurred', 'true')
    expect(rightRail).toHaveAttribute('data-blurred', 'true')
    expect(panel.className).toContain('pointer-events-none')
    expect(panel.className).toContain('opacity-45')
  })
})
