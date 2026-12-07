import { useEffect, useRef } from 'react'

export interface UseMarblesPinchGestureOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  isPaused?: boolean
  isDisabled?: boolean
  onPinchOut: () => void
  onPinchIn: () => void
}

function getTwoPointerDistance(pointers: Map<number, { x: number; y: number }>): number {
  const iter = pointers.values()
  const first = iter.next().value
  const second = iter.next().value
  if (!first || !second) return 0
  return Math.hypot(second.x - first.x, second.y - first.y)
}

/**
 * Detects 2-finger pinch-out / pinch-in on touchscreens and wheel zoom gestures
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
    const container = containerRef.current
    if (!container) return

    const handlePointerDown = (e: PointerEvent) => {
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
      if (pinchBaseDistRef.current && pinchBaseDistRef.current > 0 && dist > 0) {
        const scale = dist / pinchBaseDistRef.current
        if (scale >= 1.12) {
          onPinchOutRef.current()
          pinchBaseDistRef.current = dist
        } else if (scale <= 0.88) {
          onPinchInRef.current()
          pinchBaseDistRef.current = dist
        }
      } else {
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
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-testid="geometry-tuner"]')) return

      e.preventDefault()
      const deltaMult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1
      const dy = e.deltaY * deltaMult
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
