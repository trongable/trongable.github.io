import React, { useRef } from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import { createMarbleStates } from '@/features/marbles/math/marblePhysics'
import { useMarbleSlotInteraction } from '@/features/marbles/hooks/useMarbleSlotInteraction'

interface HarnessProps {
  mayhemMode: boolean
  wasOrbitDrag?: boolean
  onSelectPovMarble: (idx: number) => void
  onTriggerMayhem: () => void
  onTriggerRender?: () => void
}

const SlotInteractionHarness: React.FC<HarnessProps> = ({
  mayhemMode,
  wasOrbitDrag = false,
  onSelectPovMarble,
  onTriggerMayhem,
}) => {
  const bodiesRef = useRef(createMarbleStates(MARBLE_SPECS.slice(0, 3)))
  const wasOrbitDragRef = useRef(wasOrbitDrag)
  wasOrbitDragRef.current = wasOrbitDrag

  const { handleSlotKnock, handleSlotSelect } = useMarbleSlotInteraction({
    bodiesRef,
    wasOrbitDragRef,
    isPaused: false,
    mayhemMode,
    focusedMarbleIndex: null,
    onSelectPovMarble,
    onTriggerMayhem,
    playMarbleSound: vi.fn(),
  })

  return (
    <div>
      {[0, 1, 2].map((idx) => (
        <button
          key={idx}
          type="button"
          data-testid={`slot-${idx}`}
          onPointerDown={(e) =>
            handleSlotKnock(idx, {
              stopPropagation: () => e.stopPropagation(),
              point: new THREE.Vector3(0, 0, 0),
              nativeEvent: e.nativeEvent,
            } as unknown as ThreeEvent<PointerEvent>)
          }
          onClick={(e) =>
            handleSlotSelect(idx, {
              stopPropagation: () => e.stopPropagation(),
              nativeEvent: e.nativeEvent,
            } as unknown as ThreeEvent<MouseEvent>)
          }
        >
          slot-{idx}
        </button>
      ))}
    </div>
  )
}

describe('useMarbleSlotInteraction', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('commits POV on the 3rd marble on pointerup even when mayhemMode has not re-rendered or click misses', () => {
    const onSelectPovMarble = vi.fn()
    const onTriggerMayhem = vi.fn()
    const { getByTestId } = render(
      <SlotInteractionHarness
        mayhemMode={false}
        onSelectPovMarble={onSelectPovMarble}
        onTriggerMayhem={onTriggerMayhem}
      />
    )

    // Clicks 1 and 2 knock without triggering mayhem or POV
    fireEvent.pointerDown(getByTestId('slot-0'), { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(window, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerDown(getByTestId('slot-1'), { clientX: 120, clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(window, { clientX: 120, clientY: 100, pointerId: 1 })
    expect(onTriggerMayhem).not.toHaveBeenCalled()
    expect(onSelectPovMarble).not.toHaveBeenCalled()

    // 3rd tap triggers mayhem on pointerDown and follows slot 2 on pointerUp even before mayhemMode flips
    fireEvent.pointerDown(getByTestId('slot-2'), { clientX: 150, clientY: 100, pointerId: 1 })
    expect(onTriggerMayhem).toHaveBeenCalledTimes(1)
    expect(onSelectPovMarble).not.toHaveBeenCalled()

    fireEvent.pointerUp(window, { clientX: 151, clientY: 101, pointerId: 1 })
    expect(onSelectPovMarble).toHaveBeenCalledTimes(1)
    expect(onSelectPovMarble).toHaveBeenCalledWith(2)
  })

  it('deduplicates trailing click after 3rd-marble pointerup and ignores mismatched pointerId', () => {
    const onSelectPovMarble = vi.fn()
    const onTriggerMayhem = vi.fn()
    const { getByTestId, rerender } = render(
      <SlotInteractionHarness
        mayhemMode={false}
        onSelectPovMarble={onSelectPovMarble}
        onTriggerMayhem={onTriggerMayhem}
      />
    )

    fireEvent.pointerDown(getByTestId('slot-0'), { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerDown(getByTestId('slot-1'), { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerDown(getByTestId('slot-2'), { clientX: 200, clientY: 200, pointerId: 1 })

    rerender(
      <SlotInteractionHarness
        mayhemMode={true}
        onSelectPovMarble={onSelectPovMarble}
        onTriggerMayhem={onTriggerMayhem}
      />
    )

    // Stray pointerId 2 up does not clear or trigger tap for pointerId 1
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200, pointerId: 2 })
    expect(onSelectPovMarble).not.toHaveBeenCalled()

    // Matching pointerId 1 up commits POV once; trailing click does not double-fire
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200, pointerId: 1 })
    fireEvent.click(getByTestId('slot-2'))
    expect(onSelectPovMarble).toHaveBeenCalledTimes(1)
    expect(onSelectPovMarble).toHaveBeenCalledWith(2)
  })

  it('does not commit POV on the 3rd tap if pointer moved >= 6px before pointerup', () => {
    const onSelectPovMarble = vi.fn()
    const onTriggerMayhem = vi.fn()
    const { getByTestId } = render(
      <SlotInteractionHarness
        mayhemMode={false}
        onSelectPovMarble={onSelectPovMarble}
        onTriggerMayhem={onTriggerMayhem}
      />
    )

    fireEvent.pointerDown(getByTestId('slot-0'), { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerDown(getByTestId('slot-1'), { pointerId: 1 })
    fireEvent.pointerUp(window, { pointerId: 1 })
    fireEvent.pointerDown(getByTestId('slot-2'), { clientX: 100, clientY: 100, pointerId: 1 })
    expect(onTriggerMayhem).toHaveBeenCalledTimes(1)

    fireEvent.pointerUp(window, { clientX: 110, clientY: 100, pointerId: 1 })
    expect(onSelectPovMarble).not.toHaveBeenCalled()
  })
})
