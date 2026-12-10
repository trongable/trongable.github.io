import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import type { GalleryItem } from '@/features/gallery/data/galleryData'
import { isImageDecoded } from '@/utils/imagePreload'

export function getStageSizeStyle(item: GalleryItem) {
  const aspect = item.type === 'video' ? 16 / 9 : item.aspectRatio
  return {
    width: `min(90vw, ${(80 * aspect).toFixed(2)}vh)`,
    height: `min(80vh, ${(90 / aspect).toFixed(2)}vw)`,
  }
}

export interface TheaterMediaPaneProps {
  item: GalleryItem
  isActivePane: boolean
  isMuted?: boolean
  loadedHqUrl?: string | null
  onHqLoaded?: (url: string) => void
  isSwipeBlockedRef?: React.RefObject<boolean>
}

/**
 * Renders either the interactive YouTube iframe + upper swipe/tap shield
 * or the progressive thumbnail -> decoded HQ photo frame for `GalleryTheaterOverlay`.
 */
export const TheaterMediaPane: React.FC<TheaterMediaPaneProps> = ({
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
