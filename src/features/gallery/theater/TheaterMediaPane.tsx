import React from 'react'
import type { GalleryItem } from '@/features/gallery/data/galleryData'
import { isImageDecoded } from '@/features/gallery/imagePreload'
import { getStageSizeStyle } from '@/features/gallery/theater/theaterNavigationMath'
import { useYouTubeEmbedPlayer } from '@/features/gallery/theater/useYouTubeEmbedPlayer'

export { getStageSizeStyle }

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
  const { iframeRef, initialMuted, handleIframeLoad, handleShieldClick } = useYouTubeEmbedPlayer({
    itemId: item.id,
    isActivePane,
    isVideo,
    isMuted,
    isSwipeBlockedRef,
  })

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
