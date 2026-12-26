import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { MarbleBadge } from '@/features/topologies/badge/MarbleBadge'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import { pickDistinctMarbleIndex } from '@/features/marbles/math/marbleGlitchMath'
import { ORNAMENT_MARBLE_FRAGMENT_SHADER } from '@/features/marbles/shaders/ornamentMarbleShader'
import { clearFrameRegistry, runFrames, stepFrame } from '@/testUtils/r3fTestUtils'

describe('MarbleBadge Component', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('uses pure RGB chromatic aberration without surface glitch corruption in ornamentMarbleShader', () => {
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).toContain('samplePhotoWithAberration')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).toContain('uGlitchOffset')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).toContain('uGlitchIntensity')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).not.toContain('tileRoll')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).not.toContain('scanline')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).not.toContain('sliceShift')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).not.toContain('uGlitchMap')
    expect(ORNAMENT_MARBLE_FRAGMENT_SHADER).not.toContain('uGlitchTint')
  })

  it('renders a marble sphere from MARBLE_SPECS and navigates to /marbles on click when expanded', () => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    render(
      <MarbleBadge
        path="/marbles"
        isHovered={false}
        isExpanded={true}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    const mesh = screen.getByTestId('marble-badge-mesh')
    expect(mesh).toBeInTheDocument()
    const marbleId = mesh.getAttribute('name')
    expect(MARBLE_SPECS.some((m) => m.id === marbleId)).toBe(true)

    fireEvent.pointerOver(mesh)
    expect(handleHover).toHaveBeenCalledWith(true)

    fireEvent.click(mesh)
    expect(handleSelect).toHaveBeenCalledWith('/marbles')

    fireEvent.pointerOut(mesh)
    expect(handleHover).toHaveBeenCalledWith(false)
  })

  it('ignores click and hover when collapsed (isExpanded = false)', () => {
    const handleSelect = vi.fn()
    const handleHover = vi.fn()

    render(
      <MarbleBadge
        path="/marbles"
        isHovered={false}
        isExpanded={false}
        onSelect={handleSelect}
        onHover={handleHover}
      />
    )

    const mesh = screen.getByTestId('marble-badge-mesh')
    fireEvent.pointerOver(mesh)
    fireEvent.click(mesh)
    expect(handleHover).not.toHaveBeenCalled()
    expect(handleSelect).not.toHaveBeenCalled()
  })

  it('rotates continuously on useFrame and freezes rotation when isPaused is true', () => {
    const { rerender } = render(
      <MarbleBadge
        path="/marbles"
        isHovered={false}
        isExpanded={true}
        isPaused={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    const mesh = screen.getByTestId('marble-badge-mesh') as unknown as {
      rotation: { x: number; y: number }
    }
    const startRotY = mesh.rotation.y
    const startRotX = mesh.rotation.x

    act(() => {
      runFrames(10, 0.016)
    })

    expect(mesh.rotation.y).toBeGreaterThan(startRotY)
    expect(mesh.rotation.x).toBeGreaterThan(startRotX)

    const pausedRotY = mesh.rotation.y
    const pausedRotX = mesh.rotation.x

    rerender(
      <MarbleBadge
        path="/marbles"
        isHovered={false}
        isExpanded={true}
        isPaused={true}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    act(() => {
      runFrames(10, 0.016)
    })

    expect(mesh.rotation.y).toBe(pausedRotY)
    expect(mesh.rotation.x).toBe(pausedRotX)
  })

  it.each([
    ['glitch', { isGlitching: true, isHovered: false }],
    ['hover', { isGlitching: false, isHovered: true }],
  ])('applies unified chromatic-aberration glitch/hover effect on %s and swaps marble image', (_, activeProps) => {
    const { rerender } = render(
      <MarbleBadge
        path="/marbles"
        isHovered={false}
        isExpanded={true}
        isGlitching={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    const group = screen.getByTestId('marble-badge-group') as unknown as {
      scale: { x: number; y: number; z: number }
    }
    const mesh = screen.getByTestId('marble-badge-mesh')
    const initialId = mesh.getAttribute('name')

    act(() => {
      stepFrame(0.016)
    })
    expect(group.scale.x).toBeCloseTo(1.0, 5)

    // Activate effect (glitch or hover)
    rerender(
      <MarbleBadge
        path="/marbles"
        isExpanded={true}
        isGlitching={activeProps.isGlitching}
        isHovered={activeProps.isHovered}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    act(() => {
      runFrames(5, 0.02)
    })

    expect(group.scale.x).toBeCloseTo(1.12, 5)
    expect(mesh.getAttribute('name')).not.toBe(initialId)

    // End effect — settles onto a different resting marble image and returns scale to 1.0
    rerender(
      <MarbleBadge
        path="/marbles"
        isHovered={false}
        isExpanded={true}
        isGlitching={false}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />
    )

    act(() => {
      stepFrame(0.016)
    })

    expect(group.scale.x).toBeCloseTo(1.0, 5)
    const settledId = mesh.getAttribute('name')
    expect(MARBLE_SPECS.some((m) => m.id === settledId)).toBe(true)
    expect(settledId).not.toBe(initialId)
  })

  it('always selects a strictly distinct marble index when count > 1', () => {
    for (let current = 0; current < MARBLE_SPECS.length; current++) {
      for (let i = 0; i < 10; i++) {
        const next = pickDistinctMarbleIndex(current, MARBLE_SPECS.length)
        expect(next).not.toBe(current)
        expect(next).toBeGreaterThanOrEqual(0)
        expect(next).toBeLessThan(MARBLE_SPECS.length)
      }
    }
  })
})
