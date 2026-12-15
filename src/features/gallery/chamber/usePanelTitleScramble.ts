import { useState, useEffect, useRef } from 'react'
import type { MediaKind } from '@/features/gallery/data/galleryData'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import { preloadAndDecodeImage } from '@/features/gallery/imagePreload'

interface UsePanelTitleScrambleOptions {
  title: string
  type: MediaKind
  hqImageUrl?: string
  imageUrl: string
  effectiveFocused: boolean
  isDimmed: boolean
}

/**
 * Triggers the 8-step cyber glyph scramble on the panel title and speculatively
 * pre-decodes high-resolution photo assets whenever panel focus activates.
 */
export function usePanelTitleScramble({
  title,
  type,
  hqImageUrl,
  imageUrl,
  effectiveFocused,
  isDimmed,
}: UsePanelTitleScrambleOptions): string {
  const [displayTitle, setDisplayTitle] = useState(title.toLowerCase())
  const scrambleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (scrambleTimerRef.current) {
      clearInterval(scrambleTimerRef.current)
      scrambleTimerRef.current = null
    }

    if (!effectiveFocused || isDimmed) {
      setDisplayTitle(title.toLowerCase())
      return
    }

    if (type === 'photo') {
      preloadAndDecodeImage(hqImageUrl || imageUrl)
    }

    let iter = 0
    const maxCount = Math.min(4, Math.max(1, Math.ceil(title.length * 0.35)))
    scrambleTimerRef.current = setInterval(() => {
      iter++
      const progress = iter / 8
      const count = Math.max(1, Math.round(progress * maxCount))
      setDisplayTitle(scrambleGlyphs(title.toLowerCase(), count).toLowerCase())
      if (iter >= 8 && scrambleTimerRef.current) {
        clearInterval(scrambleTimerRef.current)
        scrambleTimerRef.current = null
        setDisplayTitle(title.toLowerCase())
      }
    }, 40)

    return () => {
      if (scrambleTimerRef.current) {
        clearInterval(scrambleTimerRef.current)
        scrambleTimerRef.current = null
      }
    }
  }, [effectiveFocused, isDimmed, title, type, hqImageUrl, imageUrl])

  return displayTitle
}
