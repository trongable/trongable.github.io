import type React from 'react'
import { useCallback, useEffect, useRef } from 'react'
import { parseYouTubePlayerState } from '@/features/gallery/theater/theaterNavigationMath'

const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com'

function postYouTubeMessage(iframe: HTMLIFrameElement | null, payload: Record<string, unknown>): void {
  try {
    iframe?.contentWindow?.postMessage(JSON.stringify(payload), YOUTUBE_EMBED_ORIGIN)
  } catch {
    // Ignore cross-origin postMessage errors in restricted contexts
  }
}

interface UseYouTubeEmbedPlayerOptions {
  itemId: string
  isActivePane: boolean
  isVideo: boolean
  isMuted: boolean
  isSwipeBlockedRef?: React.RefObject<boolean>
}

/**
 * Manages YouTube iframe `postMessage` state synchronization, live mute toggles,
 * and click-shield play/pause control without reloading the embedded player.
 */
export function useYouTubeEmbedPlayer({
  itemId,
  isActivePane,
  isVideo,
  isMuted,
  isSwipeBlockedRef,
}: UseYouTubeEmbedPlayerOptions) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const isPlayingRef = useRef(true)

  // Capture initial mute state per video item so live toggles use postMessage without reloading the iframe
  const initialMutedRef = useRef(isMuted)
  const initialMuteItemIdRef = useRef(itemId)
  if (initialMuteItemIdRef.current !== itemId) {
    initialMuteItemIdRef.current = itemId
    initialMutedRef.current = isMuted
  }
  const initialMuted = initialMutedRef.current
  const prevMutedRef = useRef(isMuted)

  useEffect(() => {
    isPlayingRef.current = true
  }, [itemId])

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

  return { iframeRef, initialMuted, handleIframeLoad, handleShieldClick }
}
