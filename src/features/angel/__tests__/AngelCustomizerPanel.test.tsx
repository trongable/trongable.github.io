import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { AngelCustomizerPanel } from '@/features/angel/components/AngelCustomizerPanel'
import { DEFAULT_ANGEL_CONFIG, AngelAvatarConfig } from '@/features/angel/data/angelCatalog'

function renderPanel(initial: AngelAvatarConfig = DEFAULT_ANGEL_CONFIG) {
  const onChange = vi.fn()
  const onReset = vi.fn()
  const onRandomize = vi.fn()
  const onCopyLink = vi.fn()
  const onSavePng = vi.fn()
  const onFocusChange = vi.fn()
  const onToggleTurntable = vi.fn()

  const utils = render(
    <AngelCustomizerPanel
      config={initial}
      onChange={onChange}
      onReset={onReset}
      onRandomize={onRandomize}
      onCopyLink={onCopyLink}
      onSavePng={onSavePng}
      copiedLink={false}
      focusPreset="full"
      onFocusChange={onFocusChange}
      isTurntableActive={false}
      onToggleTurntable={onToggleTurntable}
    />
  )

  return {
    ...utils,
    onChange,
    onReset,
    onRandomize,
    onCopyLink,
    onSavePng,
    onFocusChange,
    onToggleTurntable,
  }
}

describe('AngelCustomizerPanel', () => {
  it('renders section titles and handles body controls with realistic eye & white-first wing colors', () => {
    const { onChange, onFocusChange } = renderPanel()

    expect(screen.getByLabelText('view')).toBeInTheDocument()
    expect(screen.getByText('customize')).toBeInTheDocument()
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

    // Realistic eye color swatch and custom wing color picker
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
    const { onChange, onFocusChange } = renderPanel(dressedConfig)

    expect(screen.queryByTestId('tab-stage')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('tab-hair'))
    expect(onFocusChange).toHaveBeenLastCalledWith('face')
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
  })

  it('triggers full body view icon button, turntable spin, and bottom studio actions', () => {
    const {
      onFocusChange,
      onToggleTurntable,
      onRandomize,
      onReset,
      onCopyLink,
      onSavePng,
    } = renderPanel()

    expect(screen.queryByRole('button', { name: 'face' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'feet' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Full body view' }))
    expect(onFocusChange).toHaveBeenCalledWith('full')

    fireEvent.click(screen.getByRole('button', { name: /spin off/i }))
    expect(onToggleTurntable).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'random' }))
    expect(onRandomize).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'reset' }))
    expect(onReset).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'share' }))
    expect(onCopyLink).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'save png' }))
    expect(onSavePng).toHaveBeenCalledTimes(1)

    // Bottom action bar uses a 2x2 grid so icons + full labels fit cleanly
    const randomBtn = screen.getByRole('button', { name: 'random' })
    expect(randomBtn.parentElement?.className).toContain('grid-cols-2')
    expect(randomBtn.querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'reset' }).querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'share' }).querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'save png' }).querySelector('svg')).not.toBeNull()
  })

  it('adds Tuner pill clearance when isTunerVisible is true and blurs/dims when isBlurred is true', () => {
    const baseProps = {
      config: DEFAULT_ANGEL_CONFIG,
      onChange: vi.fn(),
      onReset: vi.fn(),
      onRandomize: vi.fn(),
      onCopyLink: vi.fn(),
      onSavePng: vi.fn(),
      copiedLink: false,
      focusPreset: 'full' as const,
      onFocusChange: vi.fn(),
      isTurntableActive: false,
      onToggleTurntable: vi.fn(),
    }

    const { rerender } = render(<AngelCustomizerPanel {...baseProps} />)
    const panel = screen.getByTestId('angel-customizer-panel')
    expect(panel.className).toContain('md:bottom-6')
    expect(panel).not.toHaveAttribute('data-blurred')
    expect(panel.className).not.toContain('pointer-events-none')

    rerender(<AngelCustomizerPanel {...baseProps} isTunerVisible={true} isBlurred={true} />)
    expect(panel.className).toContain('md:bottom-[4.5rem]')
    expect(panel.className).toContain('pb-14')
    expect(panel).toHaveAttribute('data-blurred', 'true')
    expect(panel.className).toContain('pointer-events-none')
    expect(panel.className).toContain('opacity-45')
  })
})
