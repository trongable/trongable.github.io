import { useRef } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as THREE from 'three'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { SceneContainer } from '@/features/scene/SceneContainer'
import { GeometryDispatcher } from '@/features/topologies/GeometryDispatcher'
import { DEFAULT_GEOMETRY_PARAMS } from '@/features/topologies/config/geometryConfig'
import { useHomeInteraction } from '@/pages/home/useHomeInteraction'
import { clearFrameRegistry, runFrames } from '@/testUtils/r3fTestUtils'

function InteractiveHomeHarness({
  isExpanded = true,
  isPaused = false,
  onBackgroundClick = vi.fn(),
  onSelect = vi.fn(),
}: {
  isExpanded?: boolean
  isPaused?: boolean
  onBackgroundClick?: () => void
  onSelect?: (path: string) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const {
    spinDeltaRef,
    spinVelocityRef,
    isDraggingSpinRef,
    zoomScaleRef,
    suppressNextClickRef,
    handlePointerDown,
  } = useHomeInteraction({
    containerRef,
    isExpanded,
    isPaused,
  })

  return (
    <SceneContainer
      containerRef={containerRef}
      isPaused={isPaused}
      suppressNextClickRef={suppressNextClickRef}
      onPointerDown={handlePointerDown}
      onBackgroundClick={onBackgroundClick}
    >
      <GeometryDispatcher
        mode="tesseract"
        params={DEFAULT_GEOMETRY_PARAMS}
        isExpanded={isExpanded}
        isPaused={isPaused}
        onSelect={onSelect}
        spinDeltaRef={spinDeltaRef}
        spinVelocityRef={spinVelocityRef}
        isDraggingSpinRef={isDraggingSpinRef}
        zoomScaleRef={zoomScaleRef}
      />
    </SceneContainer>
  )
}

describe('Home drag-to-spin and pinch-to-zoom', () => {
  beforeEach(() => {
    clearFrameRegistry()
  })

  it('spins the topology quaternion in any direction when dragged without triggering background collapse', () => {
    const onBackgroundClick = vi.fn()
    render(<InteractiveHomeHarness isExpanded={true} onBackgroundClick={onBackgroundClick} />)

    const container = screen.getByTestId('scene-container')
    const spinGroup = screen.getByTestId('home-spin-group') as unknown as THREE.Group

    const initialQuat = spinGroup.quaternion.clone()

    fireEvent.pointerDown(container, { clientX: 200, clientY: 200, pointerId: 1 })
    fireEvent.pointerMove(window, { clientX: 310, clientY: 140, pointerId: 1 })

    act(() => {
      runFrames(2, 0.016)
    })

    expect(spinGroup.quaternion.angleTo(initialQuat)).toBeGreaterThan(0.1)

    fireEvent.pointerUp(window, { clientX: 310, clientY: 140, pointerId: 1 })
    fireEvent.click(container)

    expect(onBackgroundClick).not.toHaveBeenCalled()
  })

  it('scales the topology larger on pinch-out and smaller on pinch-in via 2-finger touch and ctrl+wheel', () => {
    render(<InteractiveHomeHarness isExpanded={true} />)

    const container = screen.getByTestId('scene-container')
    const spinGroup = screen.getByTestId('home-spin-group') as unknown as THREE.Group

    // Two-finger pinch out (fingers move further apart -> scale > 1.0)
    fireEvent.pointerDown(container, { clientX: 200, clientY: 200, pointerId: 1 })
    fireEvent.pointerDown(container, { clientX: 260, clientY: 200, pointerId: 2 })
    fireEvent.pointerMove(window, { clientX: 160, clientY: 200, pointerId: 1 })
    fireEvent.pointerMove(window, { clientX: 300, clientY: 200, pointerId: 2 })

    act(() => {
      runFrames(30, 0.016)
    })
    expect(spinGroup.scale.x).toBeGreaterThan(1.3)

    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 2 })

    // Ctrl+wheel pinch in shrinks scale down toward minimum (0.55)
    for (let i = 0; i < 6; i++) {
      fireEvent.wheel(container, { deltaY: 160, ctrlKey: true })
    }
    act(() => {
      runFrames(45, 0.016)
    })
    expect(spinGroup.scale.x).toBeLessThan(1.0)
    expect(spinGroup.scale.x).toBeGreaterThanOrEqual(0.55)
  })

  it('spins the topology quaternion on 2-finger trackpad scroll (wheel without ctrlKey)', () => {
    render(<InteractiveHomeHarness isExpanded={true} />)

    const container = screen.getByTestId('scene-container')
    const spinGroup = screen.getByTestId('home-spin-group') as unknown as THREE.Group
    const initialQuat = spinGroup.quaternion.clone()
    const initialScale = spinGroup.scale.x

    fireEvent.wheel(container, { deltaX: 120, deltaY: -80, ctrlKey: false })

    act(() => {
      runFrames(3, 0.016)
    })

    expect(spinGroup.quaternion.angleTo(initialQuat)).toBeGreaterThan(0.05)
    expect(spinGroup.scale.x).toBeCloseTo(initialScale, 3)
  })
})
