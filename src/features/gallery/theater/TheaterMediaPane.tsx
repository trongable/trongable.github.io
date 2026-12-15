import React, { useCallback, useEffect, useRef } from 'react'
import type { GalleryItem } from '@/features/gallery/data/galleryData'
import { isImageDecoded } from '@/features/gallery/imagePreload'
import { parseYouTubePlayerState } from '@/features/gallery/theater/theaterNavigationMath'

const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com'

function postYouTubeMessage(iframe: HTMLIFrameElement | null, payload: Record<string, unknown>): void {
  try {
    iframe?.contentWindow?.postMessage(JSON.stringify(payload), YOUTUBE_EMBED_ORIGIN)
  } catch {
    // Ignore cross-origin postMessage errors in restricted contexts
  }
}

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
  const isPlayingRef = useRef(true)

  // Capture initial mute state per video item so live toggles use postMessage without reloading the iframe
  const initialMutedRef = useRef(isMuted)
  const initialMuteItemIdRef = useRef(item.id)
  if (initialMuteItemIdRef.current !== item.id) {
    initialMuteItemIdRef.current = item.id
    initialMutedRef.current = isMuted
  }
  const initialMuted = initialMutedRef.current
  const prevMutedRef = useRef(isMuted)

  useEffect(() => {
    isPlayingRef.current = true
  }, [item.id])

  useEffect(() => {
    if (!isActivePane || !isVideo || typeof window === 'undefined') return
    const handleMessage = (e: MessageEvent) => {
      if (e.origin && !e.origin.includes('youtube')) return
      const state = parseYouTubePlayerState(e.data)
      if (typeof state === 'number') {
        isPlayingRef.current = state === 1 || state === 3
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
      postYouTubeMessage(iframeRef.current, {
        event: 'command',
        func: isMuted ? 'mute' : 'unMute',
        args: [],
      })
    }
  }, [isActivePane, isVideo, isMuted])

  const handleIframeLoad = useCallback(() => {
    postYouTubeMessage(iframeRef.current, { event: 'listening', id: 1 })
    postYouTubeMessage(iframeRef.current, {
      event: 'command',
      func: 'addEventListener',
      args: ['onStateChange'],
    })
  }, [])

  const handleShieldClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation()
      if (isSwipeBlockedRef?.current) return
      const nextPlaying = !isPlayingRef.current
      isPlayingRef.current = nextPlaying
      postYouTubeMessage(iframeRef.current, {
        event: 'command',
        func: nextPlaying ? 'playVideo' : 'pauseVideo',
        args: [],
      })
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
