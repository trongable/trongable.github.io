import { useEffect, useRef } from 'react'
import { normalizeWheelDelta } from '@/utils/gestureUtils'
import {
  MarblePovOrbitState,
  POV_DEFAULT_PITCH,
  POV_WHEEL_IDLE_MS,
} from '@/features/marbles/math/marblePovMath'

export type { MarblePovOrbitState } from '@/features/marbles/math/marblePovMath'

export interface UseMarblePovOrbitOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  isActive: boolean
  isPaused?: boolean
  onExitPov?: () => void
}

/**
 * Coordinates 360° horizontal orbit panning, two-finger touchpad wheel panning,
 * and rubber-banded vertical panning when in 3rd-person marble POV during Mayhem mode.
 */
export function useMarblePovOrbit({
  containerRef,
  isActive,
  isPaused = false,
  onExitPov,
}: UseMarblePovOrbitOptions) {
  const orbitRef = useRef<MarblePovOrbitState>({
    yaw: 0,
    targetYaw: 0,
    rawPitch: POV_DEFAULT_PITCH,
    targetRawPitch: POV_DEFAULT_PITCH,
    isDragging: false,
    isWheelPanning: false,
    hasManualOffset: false,
    manualIdleSeconds: 0,
  })
  const wasOrbitDragRef = useRef(false)

  const isActiveRef = useRef(isActive)
  const isPausedRef = useRef(isPaused)
  const onExitPovRef = useRef(onExitPov)
  isActiveRef.current = isActive
  isPausedRef.current = isPaused
  onExitPovRef.current = onExitPov

  useEffect(() => {
    if (!isActive) {
      orbitRef.current.isDragging = false
      orbitRef.current.isWheelPanning = false
      orbitRef.current.hasManualOffset = false
      orbitRef.current.manualIdleSeconds = 0
      orbitRef.current.rawPitch = POV_DEFAULT_PITCH
      orbitRef.current.targetRawPitch = POV_DEFAULT_PITCH
      wasOrbitDragRef.current = false
    }
  }, [isActive])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let activePointerId: number | null = null
    let pointerCount = 0
    let startX = 0
    let startY = 0
    let lastX = 0
    let lastY = 0
    let movedPastThreshold = false
    let clearDragTimer: ReturnType<typeof setTimeout> | null = null
    let wheelIdleTimer: ReturnType<typeof setTimeout> | null = null

    const handlePointerDown = (e: PointerEvent) => {
      if (!isActiveRef.current || isPausedRef.current) return
      if (e.pointerType === 'mouse' && e.button !== 0) return

      pointerCount += 1
      if (pointerCount >= 2) {
        activePointerId = null
        orbitRef.current.isDragging = false
        return
      }

      if (clearDragTimer !== null) {
        clearTimeout(clearDragTimer)
        clearDragTimer = null
      }

      activePointerId = e.pointerId ?? 0
      startX = e.clientX
      startY = e.clientY
      lastX = e.clientX
      lastY = e.clientY
      movedPastThreshold = false
      wasOrbitDragRef.current = false
    }

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isActiveRef.current || isPausedRef.current) return
      const pid = e.pointerId ?? 0
      if (activePointerId === null || activePointerId !== pid) return

      if (!movedPastThreshold) {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY)
        if (dist < 6) return
        movedPastThreshold = true
        orbitRef.current.isDragging = true
        wasOrbitDragRef.current = true
      }

      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY

      orbitRef.current.targetYaw -= dx * 0.0075
      orbitRef.current.targetRawPitch += dy * 0.0055
      orbitRef.current.hasManualOffset = true
      orbitRef.current.manualIdleSeconds = 0
    }

    const handleWindowPointerUp = (e: PointerEvent) => {
      pointerCount = Math.max(0, pointerCount - 1)
      const pid = e.pointerId ?? 0
      if (activePointerId === null || activePointerId !== pid) return

      activePointerId = null
      orbitRef.current.isDragging = false

      if (movedPastThreshold) {
        clearDragTimer = setTimeout(() => {
          wasOrbitDragRef.current = false
          clearDragTimer = null
        }, 0)
      }
      movedPastThreshold = false
    }

    const handleWheel = (e: WheelEvent) => {
      if (!isActiveRef.current || isPausedRef.current) return
      if (e.ctrlKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-testid="geometry-tuner"]')) return

      e.preventDefault()

      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800
      const dx = normalizeWheelDelta(e.deltaX, e.deltaMode, vh)
      const dy = normalizeWheelDelta(e.deltaY, e.deltaMode, vh)

      orbitRef.current.targetYaw += dx * 0.0045
      orbitRef.current.targetRawPitch -= dy * 0.0038
      orbitRef.current.isWheelPanning = true
      orbitRef.current.hasManualOffset = true
      orbitRef.current.manualIdleSeconds = 0

      if (wheelIdleTimer !== null) {
        clearTimeout(wheelIdleTimer)
      }
      wheelIdleTimer = setTimeout(() => {
        wheelIdleTimer = null
        orbitRef.current.isWheelPanning = false
      }, POV_WHEEL_IDLE_MS)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isActiveRef.current) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onExitPovRef.current?.()
      }
    }

    container.addEventListener('pointerdown', handlePointerDown)
    container.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('pointermove', handleWindowPointerMove)
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', handleWindowPointerUp)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown)
      container.removeEventListener('wheel', handleWheel)
      window.removeEventListener('pointermove', handleWindowPointerMove)
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', handleWindowPointerUp)
      window.removeEventListener('keydown', handleKeyDown)
      if (clearDragTimer !== null) clearTimeout(clearDragTimer)
      if (wheelIdleTimer !== null) clearTimeout(wheelIdleTimer)
    }
  }, [containerRef])

  return { orbitRef, wasOrbitDragRef }
}
