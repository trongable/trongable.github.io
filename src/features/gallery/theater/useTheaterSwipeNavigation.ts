import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { GalleryItem } from '@/features/gallery/data/galleryData'
import { preloadAndDecodeImage } from '@/features/gallery/imagePreload'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import { normalizeWheelDelta } from '@/utils/gestureUtils'
import {
  ExitingSlideState,
  IncomingSlideState,
  SLIDE_DURATION_MS,
  SwipeDirection,
  WHEEL_MOMENTUM_IDLE_MS,
  WHEEL_SWIPE_THRESHOLD_PX,
  resolveSwipeCommitDirection,
  resolveWrappedIndex,
} from '@/features/gallery/theater/theaterNavigationMath'

interface UseTheaterSwipeNavigationOptions {
  overlayRef: React.RefObject<HTMLDivElement | null>
  currentItem: GalleryItem | null
  items: GalleryItem[]
  isExiting: boolean
  onSelect: (item: GalleryItem) => void
  onInitiateClose: () => void
}

/**
 * Manages theater slide transitions, pointer swipe gestures, non-passive horizontal
 * touchpad wheel swipes, keyboard navigation, and adjacent HQ image pre-decoding.
 */
export function useTheaterSwipeNavigation({
  overlayRef,
  currentItem,
  items,
  isExiting,
  onSelect,
  onInitiateClose,
}: UseTheaterSwipeNavigationOptions) {
  const [dragOffsetX, setDragOffsetX] = useState(0)
  const [isDraggingSwipe, setIsDraggingSwipe] = useState(false)
  const [exitingSlide, setExitingSlide] = useState<ExitingSlideState | null>(null)
  const [incomingSlide, setIncomingSlide] = useState<IncomingSlideState | null>(null)
  const [stageMountKey, setStageMountKey] = useState(0)

  const slideSeqRef = useRef(0)
  const slideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const swipeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressBackdropClickRef = useRef(false)
  const wheelAccumXRef = useRef(0)
  const wheelLockedRef = useRef(false)
  const wheelIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const swipeRef = useRef<{
    pointerId: number | null
    startX: number
    startY: number
    lastX: number
    lastTime: number
    velocityX: number
    axisLock: 'horizontal' | 'vertical' | null
    currentDx: number
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    axisLock: null,
    currentDx: 0,
  })

  const currentIndex = currentItem ? items.findIndex((v) => v.id === currentItem.id) : -1
  const prevItem =
    items.length > 1 && currentIndex >= 0
      ? items[resolveWrappedIndex(currentIndex, items.length, 'prev')]
      : null
  const nextItem =
    items.length > 1 && currentIndex >= 0
      ? items[resolveWrappedIndex(currentIndex, items.length, 'next')]
      : null

  useEffect(() => {
    if (!currentItem) {
      setDragOffsetX(0)
      setIsDraggingSwipe(false)
      setExitingSlide(null)
      setIncomingSlide(null)
    }
  }, [currentItem])

  useEffect(() => {
    return () => {
      if (slideTimerRef.current) clearTimeout(slideTimerRef.current)
      if (swipeTimerRef.current) clearTimeout(swipeTimerRef.current)
      if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current)
    }
  }, [])

  const stepWithSlide = useCallback(
    (direction: SwipeDirection, startOffsetX = 0) => {
      if (!currentItem || items.length === 0) return
      const targetIdx = resolveWrappedIndex(currentIndex, items.length, direction)
      const targetItem = targetIdx >= 0 ? items[targetIdx] : undefined
      if (!targetItem) return

      if (slideTimerRef.current) clearTimeout(slideTimerRef.current)

      setIsDraggingSwipe(false)
      setDragOffsetX(0)

      if (!isReducedMotionEnabled() && items.length > 1 && targetItem.id !== currentItem.id) {
        const viewportW = typeof window !== 'undefined' ? window.innerWidth || 1024 : 1024
        const seq = ++slideSeqRef.current
        const fromX = (direction === 'next' ? viewportW : -viewportW) + startOffsetX
        const toX = direction === 'next' ? -viewportW : viewportW

        setExitingSlide({
          item: currentItem,
          direction,
          startOffsetX,
          toX,
          key: seq,
        })
        setIncomingSlide({ key: seq, fromX })
        setStageMountKey(seq)

        slideTimerRef.current = setTimeout(() => {
          setExitingSlide((prev) => (prev && prev.key === seq ? null : prev))
          setIncomingSlide((prev) => (prev && prev.key === seq ? null : prev))
        }, SLIDE_DURATION_MS + 30)
      } else {
        setExitingSlide(null)
        setIncomingSlide(null)
      }

      onSelect(targetItem)
    },
    [currentIndex, currentItem, onSelect, items]
  )

  const handlePrev = useCallback(() => stepWithSlide('prev', 0), [stepWithSlide])
  const handleNext = useCallback(() => stepWithSlide('next', 0), [stepWithSlide])

  const stepWithSlideRef = useRef(stepWithSlide)
  const isExitingRef = useRef(isExiting)
  const itemsLengthRef = useRef(items.length)
  stepWithSlideRef.current = stepWithSlide
  isExitingRef.current = isExiting
  itemsLengthRef.current = items.length

  // Non-passive wheel listener for two-finger touchpad horizontal swipes with momentum-tail suppression
  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay || !currentItem) return

    const handleWheel = (e: WheelEvent) => {
      if (isExitingRef.current || itemsLengthRef.current <= 1) return
      if (e.ctrlKey) return
      const targetEl = e.target as HTMLElement | null
      if (targetEl?.closest('[data-testid="geometry-tuner"]')) return

      const vw = typeof window !== 'undefined' ? window.innerWidth || 1024 : 1024
      const dx = normalizeWheelDelta(e.deltaX, e.deltaMode, vw)
      const dy = normalizeWheelDelta(e.deltaY, e.deltaMode, vw)

      if (Math.abs(dx) <= 1 || Math.abs(dx) <= Math.abs(dy)) return

      e.preventDefault()

      if (wheelIdleTimerRef.current !== null) {
        clearTimeout(wheelIdleTimerRef.current)
      }
      wheelIdleTimerRef.current = setTimeout(() => {
        wheelIdleTimerRef.current = null
        wheelLockedRef.current = false
        wheelAccumXRef.current = 0
      }, WHEEL_MOMENTUM_IDLE_MS)

      if (wheelLockedRef.current) return

      wheelAccumXRef.current += dx
      if (Math.abs(wheelAccumXRef.current) >= WHEEL_SWIPE_THRESHOLD_PX) {
        const dir: SwipeDirection = wheelAccumXRef.current > 0 ? 'next' : 'prev'
        wheelAccumXRef.current = 0
        wheelLockedRef.current = true
        stepWithSlideRef.current(dir, 0)
      }
    }

    overlay.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      overlay.removeEventListener('wheel', handleWheel)
    }
  }, [overlayRef, currentItem])

  // Keyboard navigation: ESC to close, Left/Right arrows to cycle media items
  useEffect(() => {
    if (!currentItem) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onInitiateClose()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handlePrev()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentItem, onInitiateClose, handlePrev, handleNext])

  // Pre-decode adjacent gallery items for hitch-free Prev / Next cycling
  useEffect(() => {
    if (currentIndex < 0 || items.length === 0) return

    const adjacentPrev = items[resolveWrappedIndex(currentIndex, items.length, 'prev')]
    const adjacentNext = items[resolveWrappedIndex(currentIndex, items.length, 'next')]

    if (adjacentPrev && adjacentPrev.type === 'photo') {
      preloadAndDecodeImage(adjacentPrev.hqImageUrl || adjacentPrev.imageUrl)
    }
    if (adjacentNext && adjacentNext.type === 'photo') {
      preloadAndDecodeImage(adjacentNext.hqImageUrl || adjacentNext.imageUrl)
    }
  }, [currentIndex, items])

  const handleOverlayPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isExiting || items.length <= 1) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const targetEl = e.target as HTMLElement | null
      if (targetEl?.closest('button, a, input, select, textarea')) return

      const now = performance.now()
      swipeRef.current = {
        pointerId: e.pointerId ?? 0,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastTime: now,
        velocityX: 0,
        axisLock: null,
        currentDx: 0,
      }
    },
    [isExiting, items.length]
  )

  const handleOverlayPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipeRef.current
    const pid = e.pointerId ?? 0
    if (s.pointerId === null || s.pointerId !== pid) return

    const dx = e.clientX - s.startX
    const dy = e.clientY - s.startY

    if (s.axisLock === null) {
      if (Math.hypot(dx, dy) < 8) return
      if (Math.abs(dx) >= Math.abs(dy)) {
        s.axisLock = 'horizontal'
        if (slideTimerRef.current) clearTimeout(slideTimerRef.current)
        setExitingSlide(null)
        setIncomingSlide(null)
        setIsDraggingSwipe(true)
        suppressBackdropClickRef.current = true
      } else {
        s.axisLock = 'vertical'
        return
      }
    }

    if (s.axisLock !== 'horizontal') return

    const now = performance.now()
    const dt = Math.max(8, now - s.lastTime)
    const instVx = (e.clientX - s.lastX) / dt
    s.velocityX = s.velocityX * 0.4 + instVx * 0.6
    s.lastX = e.clientX
    s.lastTime = now
    s.currentDx = dx
    setDragOffsetX(dx)
  }, [])

  const finishSwipeGesture = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
      const s = swipeRef.current
      const pid = e.pointerId ?? 0
      if (s.pointerId === null || s.pointerId !== pid) return

      const wasHorizontal = s.axisLock === 'horizontal'
      const dx = s.currentDx
      const vx = s.velocityX

      s.pointerId = null
      s.axisLock = null
      s.currentDx = 0
      s.velocityX = 0

      if (!wasHorizontal) return

      if (swipeTimerRef.current) clearTimeout(swipeTimerRef.current)
      swipeTimerRef.current = setTimeout(() => {
        swipeTimerRef.current = null
        suppressBackdropClickRef.current = false
      }, 0)

      if (!cancelled) {
        const commitDir = resolveSwipeCommitDirection(dx, vx)
        if (commitDir) {
          stepWithSlide(commitDir, dx)
          return
        }
      }

      setIsDraggingSwipe(false)
      setDragOffsetX(0)
    },
    [stepWithSlide]
  )

  return {
    dragOffsetX,
    isDraggingSwipe,
    exitingSlide,
    incomingSlide,
    stageMountKey,
    prevItem,
    nextItem,
    suppressBackdropClickRef,
    handlePrev,
    handleNext,
    handleOverlayPointerDown,
    handleOverlayPointerMove,
    finishSwipeGesture,
  }
}
