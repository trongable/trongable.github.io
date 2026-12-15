import type React from 'react'
import { useRef, useEffect } from 'react'
import { getTwoPointerDistance, normalizeWheelDelta } from '@/utils/gestureUtils'
import {
  clampHomeZoom,
  clampInertialWheelVelocity,
  computeSpinAngleDelta,
  computeTrackballMinDim,
  computeWheelZoomScale,
} from '@/pages/home/homeInteractionMath'

interface UseHomeInteractionOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  isExpanded: boolean
  isPaused: boolean
}

/**
 * Coordinates 1-pointer 3D trackball drag-to-spin (with inertial coasting)
 * and 2-finger touch / ctrl+wheel pinch-to-zoom for the expanded Home topology.
 */
export function useHomeInteraction({
  containerRef,
  isExpanded,
  isPaused,
}: UseHomeInteractionOptions) {
  const isDraggingSpinRef = useRef(false)
  const isPointerDownRef = useRef(false)
  const isPinchingRef = useRef(false)
  const suppressNextClickRef = useRef(false)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const lastPinchDistRef = useRef<number | null>(null)
  const suppressTimerRef = useRef<number | null>(null)
  const startPointerPos = useRef({ x: 0, y: 0 })
  const lastPointerPos = useRef({ x: 0, y: 0 })
  const lastMoveTimeRef = useRef(0)

  const spinDeltaRef = useRef({ yaw: 0, pitch: 0 })
  const spinVelocityRef = useRef({ vx: 0, vy: 0 })
  const pointerVelocityRef = useRef({ vx: 0, vy: 0 })
  const zoomScaleRef = useRef(1.0)
  const viewportSizeRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight || 800 : 800,
  })

  const isExpandedRef = useRef(isExpanded)
  const isPausedRef = useRef(isPaused)
  isExpandedRef.current = isExpanded
  isPausedRef.current = isPaused

  // Reset spin & zoom when topology collapses
  useEffect(() => {
    if (!isExpanded) {
      isDraggingSpinRef.current = false
      isPointerDownRef.current = false
      isPinchingRef.current = false
      activePointersRef.current.clear()
      lastPinchDistRef.current = null
      spinDeltaRef.current.yaw = 0
      spinDeltaRef.current.pitch = 0
      spinVelocityRef.current.vx = 0
      spinVelocityRef.current.vy = 0
      zoomScaleRef.current = 1.0
    }
  }, [isExpanded])

  useEffect(() => {
    const updateSize = () => {
      viewportSizeRef.current.width = window.innerWidth || 1280
      viewportSizeRef.current.height = window.innerHeight || 800
    }
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const pid = e.pointerId ?? 0
      const activePointers = activePointersRef.current
      if (activePointers.has(pid)) {
        const pt = activePointers.get(pid)!
        pt.x = e.clientX
        pt.y = e.clientY
      }

      if (!isExpandedRef.current) return

      if (activePointers.size >= 2) {
        isDraggingSpinRef.current = false
        suppressNextClickRef.current = true
        pointerVelocityRef.current.vx = 0
        pointerVelocityRef.current.vy = 0
        spinVelocityRef.current.vx = 0
        spinVelocityRef.current.vy = 0

        const dist = getTwoPointerDistance(activePointers)
        if (lastPinchDistRef.current && lastPinchDistRef.current > 0 && dist > 0) {
          zoomScaleRef.current = clampHomeZoom(
            zoomScaleRef.current * (dist / lastPinchDistRef.current)
          )
        }
        lastPinchDistRef.current = dist
        return
      }

      if (!isPointerDownRef.current || isPinchingRef.current) return

      const totalDist = Math.hypot(
        e.clientX - startPointerPos.current.x,
        e.clientY - startPointerPos.current.y
      )

      if (totalDist > 4 && !isDraggingSpinRef.current) {
        isDraggingSpinRef.current = true
        suppressNextClickRef.current = true
      }

      if (!isDraggingSpinRef.current) return

      const now = performance.now()
      const dt = Math.max((now - lastMoveTimeRef.current) / 1000, 0.008)
      lastMoveTimeRef.current = now

      const dx = e.clientX - lastPointerPos.current.x
      const dy = e.clientY - lastPointerPos.current.y
      const minDim = computeTrackballMinDim(
        viewportSizeRef.current.width,
        viewportSizeRef.current.height
      )

      const dYaw = computeSpinAngleDelta(dx, minDim)
      const dPitch = computeSpinAngleDelta(dy, minDim)

      spinDeltaRef.current.yaw += dYaw
      spinDeltaRef.current.pitch += dPitch

      const instVx = dYaw / dt
      const instVy = dPitch / dt
      pointerVelocityRef.current.vx = pointerVelocityRef.current.vx * 0.35 + instVx * 0.65
      pointerVelocityRef.current.vy = pointerVelocityRef.current.vy * 0.35 + instVy * 0.65

      lastPointerPos.current.x = e.clientX
      lastPointerPos.current.y = e.clientY
    }

    const handlePointerUp = (e?: PointerEvent) => {
      const pid = e?.pointerId ?? 0
      const activePointers = activePointersRef.current
      if (e) {
        activePointers.delete(pid)
      } else {
        activePointers.clear()
      }

      if (activePointers.size < 2) {
        lastPinchDistRef.current = null
      }

      if (activePointers.size > 0) {
        const remaining = activePointers.values().next().value
        if (remaining) {
          startPointerPos.current.x = remaining.x
          startPointerPos.current.y = remaining.y
          lastPointerPos.current.x = remaining.x
          lastPointerPos.current.y = remaining.y
        }
        return
      }

      const wasPinching = isPinchingRef.current
      isPinchingRef.current = false

      if (isPointerDownRef.current && isDraggingSpinRef.current && !wasPinching && !isPausedRef.current) {
        const now = performance.now()
        if (now - lastMoveTimeRef.current < 80) {
          spinVelocityRef.current.vx = pointerVelocityRef.current.vx * 0.85
          spinVelocityRef.current.vy = pointerVelocityRef.current.vy * 0.85
        }
      }

      pointerVelocityRef.current.vx = 0
      pointerVelocityRef.current.vy = 0
      isPointerDownRef.current = false
      isDraggingSpinRef.current = false

      if (suppressNextClickRef.current) {
        if (suppressTimerRef.current !== null) {
          window.clearTimeout(suppressTimerRef.current)
        }
        suppressTimerRef.current = window.setTimeout(() => {
          suppressTimerRef.current = null
          suppressNextClickRef.current = false
        }, 0)
      }
    }

    const handleBlur = () => {
      handlePointerUp()
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    window.addEventListener('blur', handleBlur)

    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current)
        suppressTimerRef.current = null
      }
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  // Support trackpad ctrl+wheel pinch-to-zoom and 2-finger scroll geo rotation on Home page
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let lastWheelTime = 0

    const handleNativeWheel = (e: WheelEvent) => {
      if (!isExpandedRef.current) return
      e.preventDefault()

      const w = viewportSizeRef.current.width
      const h = viewportSizeRef.current.height

      if (e.ctrlKey) {
        const dy = normalizeWheelDelta(e.deltaY, e.deltaMode, h)
        zoomScaleRef.current = computeWheelZoomScale(zoomScaleRef.current, dy)
        return
      }

      if (isPausedRef.current) return

      const now = performance.now()
      const dt = Math.max((now - lastWheelTime) / 1000, 0.012)
      lastWheelTime = now

      const dx = -normalizeWheelDelta(e.deltaX, e.deltaMode, h)
      const dy = -normalizeWheelDelta(e.deltaY, e.deltaMode, h)
      const minDim = computeTrackballMinDim(w, h)

      const dYaw = computeSpinAngleDelta(dx, minDim)
      const dPitch = computeSpinAngleDelta(dy, minDim)

      spinDeltaRef.current.yaw += dYaw
      spinDeltaRef.current.pitch += dPitch

      // Soft inertial nudge without fighting rapid wheel ticks
      spinVelocityRef.current.vx = clampInertialWheelVelocity(dYaw, dt)
      spinVelocityRef.current.vy = clampInertialWheelVelocity(dPitch, dt)
    }

    container.addEventListener('wheel', handleNativeWheel, { passive: false })
    return () => container.removeEventListener('wheel', handleNativeWheel)
  }, [containerRef])

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isExpandedRef.current) return
    if (e.pointerType === 'mouse' && e.button !== 0) return

    const pid = e.pointerId ?? 0
    activePointersRef.current.set(pid, { x: e.clientX, y: e.clientY })

    if (activePointersRef.current.size >= 2) {
      isPinchingRef.current = true
      isDraggingSpinRef.current = false
      suppressNextClickRef.current = true
      lastPinchDistRef.current = getTwoPointerDistance(activePointersRef.current)
      pointerVelocityRef.current.vx = 0
      pointerVelocityRef.current.vy = 0
      spinVelocityRef.current.vx = 0
      spinVelocityRef.current.vy = 0
      return
    }

    suppressNextClickRef.current = false
    isPointerDownRef.current = true
    isDraggingSpinRef.current = false
    startPointerPos.current = { x: e.clientX, y: e.clientY }
    lastPointerPos.current = { x: e.clientX, y: e.clientY }
    lastMoveTimeRef.current = performance.now()
    pointerVelocityRef.current.vx = 0
    pointerVelocityRef.current.vy = 0
    spinVelocityRef.current.vx = 0
    spinVelocityRef.current.vy = 0
  }

  return {
    spinDeltaRef,
    spinVelocityRef,
    isDraggingSpinRef,
    zoomScaleRef,
    suppressNextClickRef,
    handlePointerDown,
  }
}
