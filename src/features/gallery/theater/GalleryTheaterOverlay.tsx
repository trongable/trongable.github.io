import React, { useEffect, useCallback, useRef, useState } from 'react'
import { GalleryItem, GALLERY_DATA } from '@/features/gallery/data/galleryData'
import { useTuner } from '@/features/tuner/TunerContext'
import { useSound } from '@/context/SoundContext'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { SNAP_BACK_EASING } from '@/features/gallery/theater/theaterNavigationMath'
import { TheaterMediaPane } from '@/features/gallery/theater/TheaterMediaPane'
import { useTheaterSwipeNavigation } from '@/features/gallery/theater/useTheaterSwipeNavigation'

export interface GalleryTheaterOverlayProps {
  activeVideo?: GalleryItem | null
  activeItem?: GalleryItem | null
  items?: GalleryItem[]
  onClose: () => void
  onSelectVideo?: (item: GalleryItem) => void
  onSelectItem?: (item: GalleryItem) => void
}

export type VideoTheaterOverlayProps = GalleryTheaterOverlayProps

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
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!currentItem) {
      setHasEntered(false)
      return
    }
    const raf = requestAnimationFrame(() => setHasEntered(true))
    return () => cancelAnimationFrame(raf)
  }, [currentItem])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  // Hitch-free closing transition: smoothly dissolves overlay before invoking unmount
  const handleInitiateClose = useCallback(() => {
    if (isExiting) return
    setIsExiting(true)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null
      setIsExiting(false)
      onClose()
    }, 180)
  }, [isExiting, onClose])

  const {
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
  } = useTheaterSwipeNavigation({
    overlayRef,
    currentItem,
    items,
    isExiting,
    onSelect: handleSelect,
    onInitiateClose: handleInitiateClose,
  })

  const handleBackdropClick = useCallback(() => {
    if (suppressBackdropClickRef.current) {
      suppressBackdropClickRef.current = false
      return
    }
    handleInitiateClose()
  }, [handleInitiateClose, suppressBackdropClickRef])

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
