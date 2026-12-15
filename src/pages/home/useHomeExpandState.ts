import { useCallback, useEffect, useState } from 'react'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import { preloadUiSounds } from '@/utils/buttonSounds'

/**
 * Manages Home topology expansion state and touch press-and-hold "welcome"
 * glyph scrambling alongside initial UI sound preloading.
 */
export function useHomeExpandState(isHaloParam: boolean, isAnimationPaused: boolean) {
  const [isExpanded, setIsExpanded] = useState<boolean>(() => isHaloParam)
  const [isTouchHovered, setIsTouchHovered] = useState(false)
  const [welcomeDisplay, setWelcomeDisplay] = useState('welcome')

  useEffect(() => {
    preloadUiSounds()
  }, [])

  // Scramble glyphs while touch-hovered (press-and-hold tactile feedback on mobile)
  useEffect(() => {
    if (!isTouchHovered || isAnimationPaused) {
      setWelcomeDisplay('welcome')
      return
    }

    const interval = window.setInterval(() => {
      setWelcomeDisplay(scrambleGlyphs('welcome', Math.random() < 0.35 ? 2 : 1))
    }, 85)

    return () => window.clearInterval(interval)
  }, [isTouchHovered, isAnimationPaused])

  const handleCollapse = useCallback(() => {
    setIsExpanded(false)
    setIsTouchHovered(false)
    setWelcomeDisplay('welcome')
  }, [])

  return {
    isExpanded,
    setIsExpanded,
    isTouchHovered,
    setIsTouchHovered,
    welcomeDisplay,
    setWelcomeDisplay,
    handleCollapse,
  }
}
