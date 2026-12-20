import { useEffect, useRef } from 'react'
import {
  evaluatePinchRatio,
  getTwoPointerDistance,
  normalizeWheelDelta,
} from '@/utils/gestureUtils'
import { isInsideTunerOverlay } from '@/utils/domInteraction'

export interface UseMarblesPinchGestureOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  isPaused?: boolean
  isDisabled?: boolean
  onPinchOut: () => void
  onPinchIn: () => void
}

/**
 * Detects 2-finger pinch-in / pinch-out on touchscreens and wheel zoom gestures
 * on desktop/trackpads to toggle the zoomed skatepark arena view on `/marbles`.
 */
export function useMarblesPinchGesture({
  containerRef,
  isPaused = false,
  isDisabled = false,
  onPinchOut,
  onPinchIn,
}: UseMarblesPinchGestureOptions) {
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchBaseDistRef = useRef<number | null>(null)
  const wheelAccumRef = useRef(0)
  const wheelTimerRef = useRef<number | null>(null)

  const onPinchOutRef = useRef(onPinchOut)
  const onPinchInRef = useRef(onPinchIn)
  const isPausedRef = useRef(isPaused)
  const isDisabledRef = useRef(isDisabled)
  onPinchOutRef.current = onPinchOut
  onPinchInRef.current = onPinchIn
  isPausedRef.current = isPaused
  isDisabledRef.current = isDisabled

  useEffect(() => {
    activePointersRef.current.clear()
    pinchBaseDistRef.current = null
    wheelAccumRef.current = 0
  }, [isDisabled])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handlePointerDown = (e: PointerEvent) => {
      if (isDisabledRef.current) return
      activePointersRef.current.set(e.pointerId ?? 0, { x: e.clientX, y: e.clientY })
      if (activePointersRef.current.size >= 2) {
        pinchBaseDistRef.current = getTwoPointerDistance(activePointersRef.current)
      }
    }

    const handleWindowPointerMove = (e: PointerEvent) => {
      const pid = e.pointerId ?? 0
      const pt = activePointersRef.current.get(pid)
      if (!pt) return
      pt.x = e.clientX
      pt.y = e.clientY

      if (activePointersRef.current.size < 2 || isPausedRef.current || isDisabledRef.current) return

      const dist = getTwoPointerDistance(activePointersRef.current)
      const pinchDir = evaluatePinchRatio(dist, pinchBaseDistRef.current)
      if (pinchDir === 'out') {
        onPinchOutRef.current()
        pinchBaseDistRef.current = dist
      } else if (pinchDir === 'in') {
        onPinchInRef.current()
        pinchBaseDistRef.current = dist
      } else if (!pinchBaseDistRef.current || pinchBaseDistRef.current <= 0) {
        pinchBaseDistRef.current = dist
      }
    }

    const handleWindowPointerUp = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId ?? 0)
      if (activePointersRef.current.size < 2) {
        pinchBaseDistRef.current = null
      }
    }

    const handleWheel = (e: WheelEvent) => {
      if (isPausedRef.current || isDisabledRef.current) return
      if (isInsideTunerOverlay(e.target)) return

      e.preventDefault()
      const dy = normalizeWheelDelta(e.deltaY, e.deltaMode, window.innerHeight)
      wheelAccumRef.current += dy

      if (wheelAccumRef.current <= -35) {
        onPinchOutRef.current()
        wheelAccumRef.current = 0
      } else if (wheelAccumRef.current >= 35) {
        onPinchInRef.current()
        wheelAccumRef.current = 0
      }

      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current)
      }
      wheelTimerRef.current = window.setTimeout(() => {
        wheelTimerRef.current = null
        wheelAccumRef.current = 0
      }, 180)
    }

    container.addEventListener('pointerdown', handlePointerDown)
    container.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('pointermove', handleWindowPointerMove)
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', handleWindowPointerUp)

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown)
      container.removeEventListener('wheel', handleWheel)
      window.removeEventListener('pointermove', handleWindowPointerMove)
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', handleWindowPointerUp)
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current)
      }
    }
  }, [containerRef])
}
