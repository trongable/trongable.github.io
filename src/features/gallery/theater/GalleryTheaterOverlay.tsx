import React, { useEffect, useCallback, useMemo, useRef, useState } from 'react'
import { GalleryItem, GALLERY_DATA } from '@/features/gallery/data/galleryData'
import { useTuner } from '@/features/tuner/TunerContext'
import { useSound } from '@/context/SoundContext'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { preloadAndDecodeImage, isImageDecoded } from '@/utils/imagePreload'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'

export interface GalleryTheaterOverlayProps {
  activeVideo?: GalleryItem | null
  activeItem?: GalleryItem | null
  items?: GalleryItem[]
  onClose: () => void
  onSelectVideo?: (item: GalleryItem) => void
  onSelectItem?: (item: GalleryItem) => void
}

export type VideoTheaterOverlayProps = GalleryTheaterOverlayProps

type SwipeDirection = 'next' | 'prev'

interface ExitingSlideState {
  item: GalleryItem
  direction: SwipeDirection
  startOffsetX: number
  toX: number
  key: number
}

interface IncomingSlideState {
  key: number
  fromX: number
}

const SWIPE_COMMIT_PX = 56
const SWIPE_FLICK_MIN_PX = 24
const SWIPE_FLICK_VELOCITY_PX_MS = 0.45
const WHEEL_SWIPE_THRESHOLD_PX = 45
const WHEEL_MOMENTUM_IDLE_MS = 180
const SLIDE_DURATION_MS = 280
const SNAP_BACK_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

function getStageSizeStyle(item: GalleryItem) {
  const aspect = item.type === 'video' ? 16 / 9 : item.aspectRatio
  return {
    width: `min(90vw, ${(80 * aspect).toFixed(2)}vh)`,
    height: `min(80vh, ${(90 / aspect).toFixed(2)}vw)`,
  }
}

interface TheaterMediaPaneProps {
  item: GalleryItem
  isActivePane: boolean
  isMuted?: boolean
  loadedHqUrl?: string | null
  onHqLoaded?: (url: string) => void
  isSwipeBlockedRef?: React.RefObject<boolean>
}

const TheaterMediaPane: React.FC<TheaterMediaPaneProps> = ({
  item,
  isActivePane,
  isMuted = false,
  loadedHqUrl = null,
  onHqLoaded,
  isSwipeBlockedRef,
}) => {
  const stageSizeStyle = getStageSizeStyle(item)
  const isVideo = item.type === 'video'
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const latestMutedRef = useRef(isMuted)
  latestMutedRef.current = isMuted
  const isPlayingRef = useRef(true)

  // Capture initial mute state per video item so live toggles use postMessage without reloading the iframe
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initialMuted = useMemo(() => latestMutedRef.current, [item.id])
  const prevMutedRef = useRef(isMuted)

  useEffect(() => {
    isPlayingRef.current = true
  }, [item.id])

  useEffect(() => {
    if (!isActivePane || !isVideo || typeof window === 'undefined') return
    const handleMessage = (e: MessageEvent) => {
      if (e.origin && !e.origin.includes('youtube')) return
      if (typeof e.data !== 'string') return
      try {
        const payload = JSON.parse(e.data) as {
          event?: string
          info?: { playerState?: number } | number
        }
        const state =
          payload?.event === 'infoDelivery' && typeof payload.info === 'object' && payload.info
            ? payload.info.playerState
            : payload?.event === 'onStateChange' && typeof payload.info === 'number'
              ? payload.info
              : undefined
        if (typeof state === 'number') {
          isPlayingRef.current = state === 1 || state === 3
        }
      } catch {
        // Ignore malformed non-JSON cross-origin messages
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [isActivePane, isVideo])

  useEffect(() => {
    if (!isActivePane || !isVideo) {
      prevMutedRef.current = isMuted
      return
    }
    if (prevMutedRef.current !== isMuted) {
      prevMutedRef.current = isMuted
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({
            event: 'command',
            func: isMuted ? 'mute' : 'unMute',
            args: [],
          }),
          'https://www.youtube-nocookie.com'
        )
      } catch {
        // Ignore cross-origin postMessage errors in restricted contexts
      }
    }
  }, [isActivePane, isVideo, isMuted])

  const handleIframeLoad = useCallback(() => {
    try {
      const win = iframeRef.current?.contentWindow
      win?.postMessage(
        JSON.stringify({ event: 'listening', id: 1 }),
        'https://www.youtube-nocookie.com'
      )
      win?.postMessage(
        JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
        'https://www.youtube-nocookie.com'
      )
    } catch {
      // Ignore cross-origin postMessage errors
    }
  }, [])

  const handleShieldClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation()
      if (isSwipeBlockedRef?.current) return
      const nextPlaying = !isPlayingRef.current
      isPlayingRef.current = nextPlaying
      try {
        iframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({
            event: 'command',
            func: nextPlaying ? 'playVideo' : 'pauseVideo',
            args: [],
          }),
          'https://www.youtube-nocookie.com'
        )
      } catch {
        // Ignore cross-origin postMessage errors
      }
    },
    [isSwipeBlockedRef]
  )

  if (isVideo) {
    return (
      <div
        className="relative rounded-sm overflow-hidden border border-[var(--theme-primary)]/40 shadow-[0_0_60px_rgba(0,0,0,0.9)] bg-black flex items-center justify-center"
        style={stageSizeStyle}
      >
        {isActivePane ? (
          <>
            <iframe
              ref={iframeRef}
              src={`https://www.youtube-nocookie.com/embed/${item.youtubeId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&mute=${
                initialMuted ? 1 : 0
              }`}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={handleIframeLoad}
              className="w-full h-full border-0"
            />
            {/* Upper swipe/tap shield leaves bottom 56px native for YouTube seek/play/fullscreen controls */}
            <div
              data-testid="theater-video-swipe-shield"
              aria-label={`Toggle playback or swipe ${item.title}`}
              className="absolute inset-x-0 top-0 bottom-[56px] z-10 cursor-grab active:cursor-grabbing"
              onClick={handleShieldClick}
            />
          </>
        ) : item.thumbnailUrl ? (
          <img
            src={item.thumbnailUrl}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover select-none pointer-events-none"
          />
        ) : (
          <div className="w-full h-full bg-black" aria-hidden="true" />
        )}
      </div>
    )
  }

  const hqUrl = item.hqImageUrl || item.imageUrl
  const isHqReady = Boolean(hqUrl && (loadedHqUrl === hqUrl || isImageDecoded(hqUrl)))

  return (
    <div
      data-testid={isActivePane ? 'theater-photo-frame' : undefined}
      className="relative rounded-sm overflow-hidden border border-[var(--theme-primary)]/40 shadow-[0_0_60px_rgba(0,0,0,0.9)] bg-[#0c0b10] flex items-center justify-center"
      style={stageSizeStyle}
    >
      {item.thumbnailUrl && (
        <img
          data-testid={isActivePane ? 'theater-thumbnail-placeholder' : undefined}
          src={item.thumbnailUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none opacity-100"
        />
      )}
      {isActivePane ? (
        <img
          data-testid="theater-main-image"
          src={hqUrl}
          alt={item.title}
          decoding="async"
          loading="eager"
          onLoad={() => onHqLoaded?.(hqUrl)}
          className={`relative w-full h-full object-contain select-none pointer-events-none z-10 transition-opacity duration-150 ${
            isHqReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <img
          src={hqUrl}
          alt=""
          aria-hidden="true"
          decoding="async"
          className={`relative w-full h-full object-contain select-none pointer-events-none z-10 ${
            isHqReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  )
}

export const GalleryTheaterOverlay: React.FC<GalleryTheaterOverlayProps> = ({
  activeVideo,
  activeItem,
  items = GALLERY_DATA,
  onClose,
  onSelectVideo,
  onSelectItem,
}) => {
  const { isTunerVisible, isTerminalOpen } = useTuner()
  const { isMuted } = useSound()
  const currentItem = activeItem ?? activeVideo ?? null
  const handleSelect = onSelectItem ?? onSelectVideo ?? (() => {})

  const [isExiting, setIsExiting] = useState(false)
  const [hasEntered, setHasEntered] = useState(false)
  const [loadedHqUrl, setLoadedHqUrl] = useState<string | null>(null)
  const [dragOffsetX, setDragOffsetX] = useState(0)
  const [isDraggingSwipe, setIsDraggingSwipe] = useState(false)
  const [exitingSlide, setExitingSlide] = useState<ExitingSlideState | null>(null)
  const [incomingSlide, setIncomingSlide] = useState<IncomingSlideState | null>(null)
  const [stageMountKey, setStageMountKey] = useState(0)

  const overlayRef = useRef<HTMLDivElement | null>(null)
  const slideSeqRef = useRef(0)
  const slideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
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

  const currentIndex = currentItem
    ? items.findIndex((v) => v.id === currentItem.id)
    : -1

  const prevItem =
    items.length > 1 && currentIndex >= 0
      ? items[currentIndex > 0 ? currentIndex - 1 : items.length - 1]
      : null
  const nextItem =
    items.length > 1 && currentIndex >= 0
      ? items[currentIndex < items.length - 1 ? currentIndex + 1 : 0]
      : null

  useEffect(() => {
    if (!currentItem) {
      setHasEntered(false)
      setDragOffsetX(0)
      setIsDraggingSwipe(false)
      setExitingSlide(null)
      setIncomingSlide(null)
      return
    }
    const raf = requestAnimationFrame(() => setHasEntered(true))
    return () => cancelAnimationFrame(raf)
  }, [currentItem])

  useEffect(() => {
    return () => {
      if (slideTimerRef.current) clearTimeout(slideTimerRef.current)
      if (wheelIdleTimerRef.current) clearTimeout(wheelIdleTimerRef.current)
    }
  }, [])

  // Hitch-free closing transition: smoothly dissolves overlay before invoking unmount
  const handleInitiateClose = useCallback(() => {
    if (isExiting) return
    setIsExiting(true)
    setTimeout(() => {
      setIsExiting(false)
      onClose()
    }, 180)
  }, [isExiting, onClose])

  const stepWithSlide = useCallback(
    (direction: SwipeDirection, startOffsetX = 0) => {
      if (!currentItem || items.length === 0) return
      const targetItem =
        direction === 'prev'
          ? items[currentIndex > 0 ? currentIndex - 1 : items.length - 1]
          : items[currentIndex >= 0 && currentIndex < items.length - 1 ? currentIndex + 1 : 0]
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
        setIncomingSlide({
          key: seq,
          fromX,
        })
        setStageMountKey(seq)

        slideTimerRef.current = setTimeout(() => {
          setExitingSlide((prev) => (prev && prev.key === seq ? null : prev))
          setIncomingSlide((prev) => (prev && prev.key === seq ? null : prev))
        }, SLIDE_DURATION_MS + 30)
      } else {
        setExitingSlide(null)
        setIncomingSlide(null)
      }

      handleSelect(targetItem)
    },
    [currentIndex, currentItem, handleSelect, items]
  )

  const handlePrev = useCallback(() => {
    stepWithSlide('prev', 0)
  }, [stepWithSlide])

  const handleNext = useCallback(() => {
    stepWithSlide('next', 0)
  }, [stepWithSlide])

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
      const mult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vw : 1
      const dx = e.deltaX * mult
      const dy = e.deltaY * mult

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
  }, [currentItem])

  // Keyboard navigation: ESC to close, Left/Right arrows to cycle media items
  useEffect(() => {
    if (!currentItem) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleInitiateClose()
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
  }, [currentItem, handleInitiateClose, handlePrev, handleNext])

  // Pre-decode adjacent gallery items for hitch-free Prev / Next cycling
  useEffect(() => {
    if (currentIndex < 0 || items.length === 0) return

    const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1
    const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0

    const adjacentPrev = items[prevIndex]
    const adjacentNext = items[nextIndex]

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

      setTimeout(() => {
        suppressBackdropClickRef.current = false
      }, 0)

      if (!cancelled) {
        const shouldNext =
          dx <= -SWIPE_COMMIT_PX ||
          (dx <= -SWIPE_FLICK_MIN_PX && vx <= -SWIPE_FLICK_VELOCITY_PX_MS)
        const shouldPrev =
          dx >= SWIPE_COMMIT_PX ||
          (dx >= SWIPE_FLICK_MIN_PX && vx >= SWIPE_FLICK_VELOCITY_PX_MS)

        if (shouldNext) {
          stepWithSlide('next', dx)
          return
        }
        if (shouldPrev) {
          stepWithSlide('prev', dx)
          return
        }
      }

      setIsDraggingSwipe(false)
      setDragOffsetX(0)
    },
    [stepWithSlide]
  )

  const handleBackdropClick = useCallback(() => {
    if (suppressBackdropClickRef.current) {
      suppressBackdropClickRef.current = false
      return
    }
    handleInitiateClose()
  }, [handleInitiateClose])

  if (!currentItem) return null

  const isVideo = currentItem.type === 'video'
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth || 1024 : 1024
  const peekingItem =
    isDraggingSwipe && dragOffsetX < 0
      ? nextItem
      : isDraggingSwipe && dragOffsetX > 0
        ? prevItem
        : null
  const peekingOffsetX =
    dragOffsetX < 0 ? viewportWidth + dragOffsetX : -viewportWidth + dragOffsetX

  const isAnimatingIncoming = Boolean(incomingSlide && !isDraggingSwipe)
  const stageStyle: React.CSSProperties = isAnimatingIncoming
    ? ({
        '--theater-from-x': `${incomingSlide!.fromX}px`,
      } as React.CSSProperties)
    : {
        transform: isDraggingSwipe ? `translate3d(${dragOffsetX}px, 0, 0)` : 'translate3d(0, 0, 0)',
        transition: isDraggingSwipe ? 'none' : `transform 240ms ${SNAP_BACK_EASING}`,
      }

  const chromeVisibleClass = hasEntered && !isExiting ? 'opacity-100' : 'opacity-0'
  const mobileBottomPaddingClass = isTunerVisible
    ? isTerminalOpen
      ? 'pb-28 sm:pb-3 md:pb-6'
      : 'pb-16 sm:pb-3 md:pb-6'
    : 'pb-3 md:pb-6'
  const navLiftClass = isTunerVisible
    ? isTerminalOpen
      ? 'sm:-translate-y-[92px]'
      : 'sm:-translate-y-12'
    : ''

  return (
    <div
      ref={overlayRef}
      data-testid="video-theater-overlay"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#0a090e]/95 transition-opacity duration-200 ease-out select-none overflow-hidden touch-none ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={handleBackdropClick}
      onPointerDown={handleOverlayPointerDown}
      onPointerMove={handleOverlayPointerMove}
      onPointerUp={(e) => finishSwipeGesture(e, false)}
      onPointerCancel={(e) => finishSwipeGesture(e, true)}
    >
      {/* Top HUD Bar */}
      <div
        className={`absolute inset-x-0 top-0 p-3 md:p-6 flex items-center justify-between text-xs font-mono tracking-widest text-[var(--theme-primary)] z-20 transition-opacity duration-200 ${chromeVisibleClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleInitiateClose}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
          aria-label="Return to chamber"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>return</span>
          <span className="hidden md:inline text-[var(--theme-primary)]/50 ml-1">[esc]</span>
        </button>
      </div>

      {/* Outgoing Slide Ghost during Swipe / Touchpad / Prev-Next Animation */}
      {exitingSlide && (
        <div
          key={`exiting-${exitingSlide.key}`}
          data-testid="theater-exiting-stage"
          aria-hidden="true"
          className="absolute flex items-center justify-center p-0 z-10 pointer-events-none theater-slide-out"
          style={
            {
              '--theater-from-x': `${exitingSlide.startOffsetX}px`,
              '--theater-to-x': `${exitingSlide.toX}px`,
            } as React.CSSProperties
          }
        >
          <TheaterMediaPane
            item={exitingSlide.item}
            isActivePane={false}
            isMuted={isMuted}
            loadedHqUrl={loadedHqUrl}
          />
        </div>
      )}

      {/* Peeking Adjacent Slide during Live Swipe Drag */}
      {peekingItem && (
        <div
          data-testid="theater-peek-stage"
          aria-hidden="true"
          className="absolute flex items-center justify-center p-0 z-10 pointer-events-none"
          style={{
            transform: `translate3d(${peekingOffsetX}px, 0, 0)`,
            transition: 'none',
          }}
        >
          <TheaterMediaPane
            item={peekingItem}
            isActivePane={false}
            isMuted={isMuted}
            loadedHqUrl={loadedHqUrl}
          />
        </div>
      )}

      {/* Center Media Container locked 1:1 to 3D arrival bounds at exact viewport center (50vw, 50vh) */}
      <div
        key={`stage-${stageMountKey}`}
        data-testid="theater-media-stage"
        className={`relative flex items-center justify-center p-0 z-10 ${
          isAnimatingIncoming ? 'theater-slide-in' : ''
        }`}
        style={stageStyle}
        onClick={(e) => {
          if (suppressBackdropClickRef.current) return
          e.stopPropagation()
        }}
      >
        <TheaterMediaPane
          item={currentItem}
          isActivePane={true}
          isMuted={isMuted}
          loadedHqUrl={loadedHqUrl}
          onHqLoaded={setLoadedHqUrl}
          isSwipeBlockedRef={suppressBackdropClickRef}
        />
      </div>

      {/* Bottom HUD Bar: Centered Title & Right-Aligned Prev/Next Controls */}
      <div
        className={`absolute inset-x-0 bottom-0 px-3 pt-3 md:px-6 md:pt-6 ${mobileBottomPaddingClass} z-20 transition-opacity duration-200 ${
          isExiting ? 'opacity-0' : 'opacity-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full max-w-[90vw] mx-auto grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 text-xs font-mono tracking-wider text-[var(--theme-primary)]">
          <div className="hidden sm:block" aria-hidden="true" />

          <div
            data-testid="theater-title-wrapper"
            className="flex flex-col items-center text-center lowercase sm:col-start-2 sm:justify-self-center"
          >
            <span className="font-serif italic font-normal text-[var(--theme-highlight)] text-base md:text-lg line-clamp-1 lowercase">
              {currentItem.title.toLowerCase()}
            </span>
          </div>

          <div
            data-testid="theater-nav-controls"
            className={`flex items-center justify-center sm:justify-end gap-2 sm:col-start-3 sm:justify-self-end transition-[transform,opacity] duration-200 ${chromeVisibleClass} ${navLiftClass}`}
          >
            <button
              onClick={handlePrev}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
              aria-label={isVideo ? 'Previous video' : 'Previous item'}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="text-[11px]">prev</span>
            </button>

            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
              aria-label={isVideo ? 'Next video' : 'Next item'}
            >
              <span className="text-[11px]">next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Retain VideoTheaterOverlay export alias for full backward compatibility
export const VideoTheaterOverlay = GalleryTheaterOverlay
