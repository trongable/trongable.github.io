import type React from 'react'
import { useRef, useEffect } from 'react'
import { computeFovMetrics } from '@/features/gallery/data/galleryData'
import type { GalleryChamberParams } from '@/features/gallery/data/galleryTunerConfig'

interface UseChamberInputOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  isDimmed: boolean
  params: GalleryChamberParams
  onClearHover: () => void
  onPinchZoomMode?: (enterWallMode: boolean) => void
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

function getTwoPointerDistance(pointers: Map<number, { x: number; y: number }>): number {
  const iter = pointers.values()
  const a = iter.next().value
  const b = iter.next().value
  if (!a || !b) return 0
  return Math.hypot(b.x - a.x, b.y - a.y)
}

/**
 * Coordinates pointer drag/fling inertia, 2-finger pinch + trackpad ctrl+wheel zooming,
 * non-passive trackpad/wheel panning, and keyboard WASD/Arrow navigation for `CerebroChamber`.
 */
export function useChamberInput({
  containerRef,
  isDimmed,
  params,
  onClearHover,
  onPinchZoomMode,
}: UseChamberInputOptions) {
  const isDraggingRef = useRef(false)
  const isPointerDownRef = useRef(false)
  const isPinchingRef = useRef(false)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchBaseDistRef = useRef<number | null>(null)
  const wheelPinchAccumRef = useRef(0)
  const startPointerPos = useRef({ x: 0, y: 0 })
  const lastPointerPos = useRef({ x: 0, y: 0 })
  const dragDeltaRef = useRef({ x: 0, y: 0 })
  const wheelDeltaRef = useRef({ x: 0, y: 0 })
  const releaseVelocityRef = useRef({ vx: 0, vy: 0 })
  const lastMoveTimeRef = useRef(0)
  const pointerVelocityRef = useRef({ vx: 0, vy: 0 })
  const activeKeysRef = useRef({ left: false, right: false, up: false, down: false })
  const viewportSizeRef = useRef({
    width: typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight || 800 : 800,
  })
  const wheelPinchTimerRef = useRef<number | null>(null)

  const isDimmedRef = useRef(isDimmed)
  const paramsRef = useRef(params)
  const onClearHoverRef = useRef(onClearHover)
  const onPinchZoomModeRef = useRef(onPinchZoomMode)
  isDimmedRef.current = isDimmed
  paramsRef.current = params
  onClearHoverRef.current = onClearHover
  onPinchZoomModeRef.current = onPinchZoomMode

  useEffect(() => {
    const updateSize = () => {
      viewportSizeRef.current.width = window.innerWidth || 1280
      viewportSizeRef.current.height = window.innerHeight || 800
    }
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  // Clear held keyboard spin keys whenever overlay dims the chamber
  useEffect(() => {
    if (isDimmed) {
      activeKeysRef.current.left = false
      activeKeysRef.current.right = false
      activeKeysRef.current.up = false
      activeKeysRef.current.down = false
    }
  }, [isDimmed])

  // Window-level pointer move/up/cancel + keyboard Arrow/WASD spin & pitch
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const pid = e.pointerId ?? 0
      const activePointers = activePointersRef.current
      if (activePointers.has(pid)) {
        const pt = activePointers.get(pid)!
        pt.x = e.clientX
        pt.y = e.clientY
      }

      if (activePointers.size >= 2) {
        isDraggingRef.current = false
        pointerVelocityRef.current.vx = 0
        pointerVelocityRef.current.vy = 0
        releaseVelocityRef.current.vx = 0
        releaseVelocityRef.current.vy = 0

        if (!isDimmedRef.current) {
          const dist = getTwoPointerDistance(activePointers)
          if (pinchBaseDistRef.current && pinchBaseDistRef.current > 0 && dist > 0) {
            const scale = dist / pinchBaseDistRef.current
            if (scale >= 1.12) {
              onPinchZoomModeRef.current?.(true)
              pinchBaseDistRef.current = dist
            } else if (scale <= 0.88) {
              onPinchZoomModeRef.current?.(false)
              pinchBaseDistRef.current = dist
            }
          } else {
            pinchBaseDistRef.current = dist
          }
        }
        return
      }

      if (!isPointerDownRef.current || isPinchingRef.current) return

      const totalDist = Math.hypot(
        e.clientX - startPointerPos.current.x,
        e.clientY - startPointerPos.current.y
      )

      // 4px threshold separates intentional pans from stationary clicks
      if (totalDist > 4 && !isDraggingRef.current) {
        isDraggingRef.current = true
        onClearHoverRef.current()
      }

      if (!isDraggingRef.current) return

      const now = performance.now()
      const dt = Math.max((now - lastMoveTimeRef.current) / 1000, 0.008)
      lastMoveTimeRef.current = now

      const dx = e.clientX - lastPointerPos.current.x
      const dy = e.clientY - lastPointerPos.current.y

      const w = viewportSizeRef.current.width
      const h = viewportSizeRef.current.height
      const { fovY, horizontalFov } = computeFovMetrics(w, h)

      const activeParams = paramsRef.current
      const sensitivity = activeParams.panSensitivity * activeParams.dragMultiplier
      const deltaYaw = -(dx / w) * horizontalFov * sensitivity
      const deltaPitch = (dy / h) * fovY * sensitivity

      dragDeltaRef.current.x += deltaYaw
      dragDeltaRef.current.y += deltaPitch

      const instVx = deltaYaw / dt
      const instVy = deltaPitch / dt
      pointerVelocityRef.current.vx = pointerVelocityRef.current.vx * 0.35 + instVx * 0.65
      pointerVelocityRef.current.vy = pointerVelocityRef.current.vy * 0.35 + instVy * 0.65

      lastPointerPos.current.x = e.clientX
      lastPointerPos.current.y = e.clientY
    }

    const handleWindowPointerUp = (e?: PointerEvent) => {
      const pid = e?.pointerId ?? 0
      const activePointers = activePointersRef.current
      if (e) {
        activePointers.delete(pid)
      } else {
        activePointers.clear()
      }

      if (activePointers.size < 2) {
        pinchBaseDistRef.current = null
      }

      if (activePointers.size > 0) {
        const remaining = activePointers.values().next().value
        if (remaining) {
          lastPointerPos.current.x = remaining.x
          lastPointerPos.current.y = remaining.y
          startPointerPos.current.x = remaining.x
          startPointerPos.current.y = remaining.y
        }
        return
      }

      const wasPinching = isPinchingRef.current
      isPinchingRef.current = false

      if (!isPointerDownRef.current) return
      if (isDraggingRef.current && !wasPinching) {
        const now = performance.now()
        const activeParams = paramsRef.current
        // Commit fling velocity if lifted within 80ms of motion
        if (now - lastMoveTimeRef.current < 80 && activeParams.flingInertia > 0) {
          releaseVelocityRef.current = {
            vx: pointerVelocityRef.current.vx * activeParams.flingInertia,
            vy: pointerVelocityRef.current.vy * activeParams.flingInertia,
          }
        } else {
          releaseVelocityRef.current = { vx: 0, vy: 0 }
        }
      }
      pointerVelocityRef.current = { vx: 0, vy: 0 }
      isPointerDownRef.current = false
      isDraggingRef.current = false
    }

    const setDirectionKey = (key: string, pressed: boolean, e?: KeyboardEvent) => {
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        if (pressed) e?.preventDefault()
        activeKeysRef.current.left = pressed
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        if (pressed) e?.preventDefault()
        activeKeysRef.current.right = pressed
      } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        if (pressed) e?.preventDefault()
        activeKeysRef.current.up = pressed
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        if (pressed) e?.preventDefault()
        activeKeysRef.current.down = pressed
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isDimmedRef.current || e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) {
        return
      }
      setDirectionKey(e.key, true, e)
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      setDirectionKey(e.key, false)
    }

    const handleWindowBlur = () => {
      activeKeysRef.current.left = false
      activeKeysRef.current.right = false
      activeKeysRef.current.up = false
      activeKeysRef.current.down = false
      handleWindowPointerUp()
    }

    window.addEventListener('pointermove', handleWindowPointerMove)
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', handleWindowPointerUp)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleWindowBlur)

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove)
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', handleWindowPointerUp)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleWindowBlur)
    }
  }, [])

  // Non-passive native wheel listener consumes 2-finger trackpad swipes & ctrl+wheel pinch-to-zoom
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleNativeWheel = (e: WheelEvent) => {
      if (isDimmedRef.current) return
      e.preventDefault()

      const w = viewportSizeRef.current.width
      const h = viewportSizeRef.current.height
      // Normalize deltaMode: 0 = pixels, 1 = lines (~16px), 2 = pages (~h px)
      const deltaModeMult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1

      if (e.ctrlKey) {
        const dy = e.deltaY * deltaModeMult
        wheelPinchAccumRef.current += dy
        if (wheelPinchAccumRef.current <= -35) {
          onPinchZoomModeRef.current?.(true)
          wheelPinchAccumRef.current = 0
        } else if (wheelPinchAccumRef.current >= 35) {
          onPinchZoomModeRef.current?.(false)
          wheelPinchAccumRef.current = 0
        }
        if (wheelPinchTimerRef.current !== null) {
          window.clearTimeout(wheelPinchTimerRef.current)
        }
        wheelPinchTimerRef.current = window.setTimeout(() => {
          wheelPinchTimerRef.current = null
          wheelPinchAccumRef.current = 0
        }, 180)
        return
      }

      const { fovY, horizontalFov } = computeFovMetrics(w, h)
      const dx = e.deltaX * deltaModeMult
      const dy = e.deltaY * deltaModeMult

      const activeParams = paramsRef.current
      wheelDeltaRef.current.x += (dx / w) * horizontalFov * activeParams.panSensitivity
      wheelDeltaRef.current.y += -(dy / h) * fovY * activeParams.panSensitivity
    }

    container.addEventListener('wheel', handleNativeWheel, { passive: false })
    return () => {
      container.removeEventListener('wheel', handleNativeWheel)
      if (wheelPinchTimerRef.current !== null) {
        window.clearTimeout(wheelPinchTimerRef.current)
      }
    }
  }, [containerRef])

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const pid = e.pointerId ?? 0
    activePointersRef.current.set(pid, { x: e.clientX, y: e.clientY })

    if (activePointersRef.current.size >= 2) {
      isPinchingRef.current = true
      isDraggingRef.current = false
      pinchBaseDistRef.current = getTwoPointerDistance(activePointersRef.current)
      pointerVelocityRef.current = { vx: 0, vy: 0 }
      releaseVelocityRef.current = { vx: 0, vy: 0 }
      return
    }

    isPointerDownRef.current = true
    isDraggingRef.current = false
    startPointerPos.current = { x: e.clientX, y: e.clientY }
    lastPointerPos.current = { x: e.clientX, y: e.clientY }
    lastMoveTimeRef.current = performance.now()
    pointerVelocityRef.current = { vx: 0, vy: 0 }
    releaseVelocityRef.current = { vx: 0, vy: 0 }
  }

  return {
    isDraggingRef,
    dragDeltaRef,
    releaseVelocityRef,
    wheelDeltaRef,
    activeKeysRef,
    handlePointerDown,
  }
}
