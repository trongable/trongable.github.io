import type React from 'react'
import { useCallback, useEffect, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { knockMarble } from '@/features/marbles/math/marblePhysics'
import type { MarbleBodyState } from '@/features/marbles/math/marblePhysicsTypes'
import { writePovTelemetry, MutablePovTelemetry } from '@/features/marbles/math/marbleGlitchMath'

interface UseMarbleSlotInteractionOptions {
  bodiesRef: React.RefObject<MarbleBodyState[]>
  povTelemetryRef?: React.RefObject<MutablePovTelemetry>
  wasOrbitDragRef?: React.RefObject<boolean>
  isPaused: boolean
  mayhemMode: boolean
  focusedMarbleIndex: number | null
  onSelectPovMarble?: (idx: number) => void
  onPovMarbleInteract?: (nativeEvent?: Event) => void
  onTriggerMayhem?: () => void
  playMarbleSound: () => void
}

interface PendingMarbleTap {
  idx: number
  x: number
  y: number
  pointerId?: number
  triggersMayhem?: boolean
}

function createPendingTap(
  idx: number,
  e: ThreeEvent<PointerEvent>,
  triggersMayhem?: boolean
): PendingMarbleTap {
  return {
    idx,
    x: e.nativeEvent?.clientX ?? 0,
    y: e.nativeEvent?.clientY ?? 0,
    pointerId: e.nativeEvent?.pointerId,
    triggersMayhem,
  }
}

/**
 * Encapsulates resting-mode marble knocks (triggering Mayhem + POV follow on the 3rd click)
 * and Mayhem-mode POV marble selection across `pointerdown`, `pointerup`, and `click`.
 */
export function useMarbleSlotInteraction({
  bodiesRef,
  povTelemetryRef,
  wasOrbitDragRef,
  isPaused,
  mayhemMode,
  focusedMarbleIndex,
  onSelectPovMarble,
  onPovMarbleInteract,
  onTriggerMayhem,
  playMarbleSound,
}: UseMarbleSlotInteractionOptions) {
  const marbleClickCountRef = useRef<number>(0)
  const pendingTapRef = useRef<PendingMarbleTap | null>(null)
  const lastPointerTapRef = useRef<{ idx: number; at: number }>({ idx: -1, at: -Infinity })

  const interactionStateRef = useRef({
    isPaused,
    mayhemMode,
    focusedMarbleIndex,
    onSelectPovMarble,
    onPovMarbleInteract,
    onTriggerMayhem,
  })
  interactionStateRef.current = {
    isPaused,
    mayhemMode,
    focusedMarbleIndex,
    onSelectPovMarble,
    onPovMarbleInteract,
    onTriggerMayhem,
  }

  const commitPovSelection = useCallback(
    (idx: number, nativeEvent?: Event) => {
      interactionStateRef.current.onPovMarbleInteract?.(nativeEvent)
      playMarbleSound()
      const b = bodiesRef.current[idx]
      if (b && povTelemetryRef?.current) {
        writePovTelemetry(povTelemetryRef.current, idx, b)
      }
      interactionStateRef.current.onSelectPovMarble?.(idx)
    },
    [bodiesRef, playMarbleSound, povTelemetryRef]
  )

  const handleSlotKnock = useCallback(
    (idx: number, e: ThreeEvent<PointerEvent>) => {
      const state = interactionStateRef.current
      if (state.isPaused) return
      e.stopPropagation()
      if (state.mayhemMode) {
        state.onPovMarbleInteract?.(e.nativeEvent)
        pendingTapRef.current = createPendingTap(idx, e)
        return
      }
      playMarbleSound()
      knockMarble(bodiesRef.current, idx, e.point)
      marbleClickCountRef.current += 1
      if (marbleClickCountRef.current >= 3) {
        marbleClickCountRef.current = 0
        state.onPovMarbleInteract?.(e.nativeEvent)
        pendingTapRef.current = createPendingTap(idx, e, true)
        state.onTriggerMayhem?.()
      }
    },
    [bodiesRef, playMarbleSound]
  )

  const handleSlotSelect = useCallback(
    (idx: number, e: ThreeEvent<MouseEvent>) => {
      const state = interactionStateRef.current
      if (state.isPaused || !state.mayhemMode) return
      if (wasOrbitDragRef?.current) return
      e.stopPropagation()
      // Avoid double-triggering if pointerup already committed this exact marble tap
      if (
        lastPointerTapRef.current.idx === idx &&
        performance.now() - lastPointerTapRef.current.at < 80
      ) {
        interactionStateRef.current.onPovMarbleInteract?.(e.nativeEvent)
        lastPointerTapRef.current.at = -Infinity
        return
      }
      commitPovSelection(idx, e.nativeEvent)
    },
    [commitPovSelection, wasOrbitDragRef]
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleWindowPointerUp = (e: PointerEvent) => {
      const pending = pendingTapRef.current
      if (!pending) return
      if (
        pending.pointerId !== undefined &&
        e.pointerId !== undefined &&
        pending.pointerId !== e.pointerId
      ) {
        return
      }
      pendingTapRef.current = null
      const state = interactionStateRef.current
      if (
        state.isPaused ||
        (!state.mayhemMode && !pending.triggersMayhem) ||
        wasOrbitDragRef?.current
      ) {
        return
      }
      const dist = Math.hypot((e.clientX ?? 0) - pending.x, (e.clientY ?? 0) - pending.y)
      if (dist >= 6) return
      lastPointerTapRef.current = { idx: pending.idx, at: performance.now() }
      commitPovSelection(pending.idx, e)
    }
    const handleWindowPointerCancel = (e: PointerEvent) => {
      const pending = pendingTapRef.current
      if (
        pending &&
        pending.pointerId !== undefined &&
        e.pointerId !== undefined &&
        pending.pointerId !== e.pointerId
      ) {
        return
      }
      pendingTapRef.current = null
    }
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', handleWindowPointerCancel)
    return () => {
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', handleWindowPointerCancel)
    }
  }, [commitPovSelection, wasOrbitDragRef])

  const resetClickCount = useCallback(() => {
    marbleClickCountRef.current = 0
    pendingTapRef.current = null
  }, [])

  return { handleSlotKnock, handleSlotSelect, resetClickCount }
}
