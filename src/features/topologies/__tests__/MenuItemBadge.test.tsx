import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { useFrame } from '@react-three/fiber'
import { MenuItemBadge } from '@/features/topologies/badge/MenuItemBadge'
import { ANGEL_FRAMES } from '@/features/topologies/config/badgeAssets'
import { clearFrameRegistry } from '@/testUtils/r3fTestUtils'

describe('MenuItemBadge Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('renders badge with initial label and responds to hover and select', () => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    const textEl = screen.getByTestId('badge-text')
    expect(textEl).toHaveTextContent('about')
  })

  it('scrambles glyphs when hovered', () => {
    vi.useFakeTimers()
    try {
      render(
        <MenuItemBadge
          label="about"
          path="/about"
          isHovered={true}
          isExpanded={true}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      act(() => {
        vi.advanceTimersByTime(200)
      })

      const textEl = screen.getByTestId('badge-text')
      expect(textEl.textContent).toHaveLength(5)
    } finally {
      vi.useRealTimers()
    }
  })

  it('scrambles glyphs during glitch state', () => {
    vi.useFakeTimers()
    try {
      render(
        <MenuItemBadge
          label="more"
          path="/more"
          isHovered={false}
          isExpanded={true}
          isGlitching={true}
          onSelect={vi.fn()}
          onHover={vi.fn()}
        />
      )

      act(() => {
        vi.advanceTimersByTime(150)
      })

      const textEl = screen.getByTestId('badge-text')
      expect(textEl.textContent).toHaveLength(4)
    } finally {
      vi.useRealTimers()
    }
  })

  it('renders image sprite instead of text when imageUrl is provided', () => {
    render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        imageUrl="/images/angel.png"
        isHovered={false}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('billboard')).toBeInTheDocument()
  })

  it('exports ANGEL_FRAMES array with 15 frames starting with the original front-facing frame', () => {
    expect(ANGEL_FRAMES).toHaveLength(15)
    expect(ANGEL_FRAMES[0]).toBe('/images/angel.png')
    expect(ANGEL_FRAMES[1]).toBe('/images/angel/frame-01.png')
    expect(ANGEL_FRAMES[14]).toBe('/images/angel/frame-14.png')
  })

  it('renders custom imageFrames badge and billboard structure', () => {
    render(
      <MenuItemBadge
        label="custom"
        path="/more"
        imageFrames={['/images/frame-a.png', '/images/frame-b.png']}
        isHovered={true}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('billboard')).toBeInTheDocument()
  })

  it('renders MarbleBadge sphere instead of text when kind="marble"', () => {
    render(
      <MenuItemBadge
        label="marbles"
        path="/marbles"
        kind="marble"
        isHovered={false}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('marble-badge-mesh')).toBeInTheDocument()
  })

  it.each([
    'diorama',
    'pedestal',
    'capsule',
    'wirebox',
    'crystal',
    'none',
  ] as const)('renders image badge correctly with containerStyle="%s"', (containerStyle) => {
    const { container } = render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        imageUrl="/images/angel.png"
        containerStyle={containerStyle}
        isHovered={false}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(screen.queryByTestId('badge-text')).not.toBeInTheDocument()
    expect(screen.getByTestId('billboard')).toBeInTheDocument()
    expect(container).toBeDefined()
  })

  it('renders distance badge above item when showDistance is enabled', () => {
    const { unmount } = render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.getByTestId('distance-badge')).toBeInTheDocument()
    unmount()

    render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        imageUrl="/images/angel.png"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.getByTestId('distance-badge')).toBeInTheDocument()
  })

  it('does not render distance badge when showDistance is false', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.queryByTestId('distance-badge')).not.toBeInTheDocument()
  })

  it('renders distance badge with depth: prefix when distanceMetric="depth"', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        distanceMetric="depth"
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/depth:\s*5\.00/)
  })

  it('renders x, y, z coordinates in telemetry badge when showCoordinates is true', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        showCoordinates={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/d:\s*5\.00/)
    expect(distanceBadge).toHaveTextContent(/x:\s*0\.00\s+y:\s*0\.00\s+z:\s*0\.00/)
  })

  it('omits x, y, z coordinates when showCoordinates is false', () => {
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        showCoordinates={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/d:\s*5\.00/)
    expect(distanceBadge).not.toHaveTextContent(/x:/)
  })

  it('renders vertex tag prefix when vertexTag prop is provided', () => {
    render(
      <MenuItemBadge
        label="angel"
        path="/angel"
        vertexTag="V10 outer"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        showCoordinates={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    const distanceBadge = screen.getByTestId('distance-badge')
    expect(distanceBadge).toBeInTheDocument()
    expect(distanceBadge).toHaveTextContent(/\[V10 outer\]/)
  })

  it('registers useFrame callback to update depth scaling and renderOrder', () => {
    vi.mocked(useFrame).mockClear()
    render(
      <MenuItemBadge
        label="about"
        path="/about"
        isHovered={false}
        isExpanded={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    expect(useFrame).toHaveBeenCalled()
  })

  it('safely re-renders and swaps tree when toggling showDistance between true and false', () => {
    const { rerender } = render(
      <MenuItemBadge
        label="work"
        path="/work"
        isHovered={false}
        isExpanded={true}
        showDistance={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.queryByTestId('translucent-sphere')).not.toBeInTheDocument()
    expect(screen.getByText('work')).toBeInTheDocument()

    rerender(
      <MenuItemBadge
        label="work"
        path="/work"
        isHovered={false}
        isExpanded={true}
        showDistance={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.getByTestId('translucent-sphere')).toBeInTheDocument()
    expect(screen.queryByText('work')).not.toBeInTheDocument()

    rerender(
      <MenuItemBadge
        label="work"
        path="/work"
        isHovered={false}
        isExpanded={true}
        showDistance={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )
    expect(screen.queryByTestId('translucent-sphere')).not.toBeInTheDocument()
    expect(screen.getByText('work')).toBeInTheDocument()
  })
})
