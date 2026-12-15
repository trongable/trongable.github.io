import { useEffect, useState } from 'react'
import { INITIAL_WIDTHS } from '@/features/topologies/config/badgeAssets'
import { scrambleGlyphs } from '@/utils/glyphUtils'
import type { TroikaTextHandle } from '@/utils/troikaText'

/**
 * Manages text-badge measured width and hover/glitch cyber glyph scrambling.
 */
export function useTextScrambleLabel(
  label: string,
  enabled: boolean,
  isHovered: boolean,
  isGlitching: boolean
) {
  const [displayLabel, setDisplayLabel] = useState(label)
  const [boxWidth, setBoxWidth] = useState<number>(
    () => INITIAL_WIDTHS[label] || label.length * 0.08 + 0.14
  )

  const handleSync = (troika: TroikaTextHandle) => {
    if (troika?.geometry?.boundingBox) {
      const { min, max } = troika.geometry.boundingBox
      const measured = max.x - min.x
      if (measured > 0) {
        setBoxWidth(measured + 0.12)
      }
    }
  }

  useEffect(() => {
    if (!enabled) return
    if (!isHovered && !isGlitching) {
      setDisplayLabel(label)
      return
    }

    const intervalTime = isGlitching ? 60 : 90
    const interval = setInterval(() => {
      if (isGlitching) {
        const count = Math.min(label.length, Math.floor(Math.random() * 3) + 1)
        setDisplayLabel(scrambleGlyphs(label, count))
      } else if (isHovered) {
        if (Math.random() < 0.30) {
          setDisplayLabel(label)
        } else {
          const count = label.length > 4 && Math.random() < 0.35 ? 2 : 1
          setDisplayLabel(scrambleGlyphs(label, count))
        }
      }
    }, intervalTime)

    return () => {
      clearInterval(interval)
      setDisplayLabel(label)
    }
  }, [enabled, isHovered, isGlitching, label])

  return {
    displayLabel,
    boxWidth,
    handleSync,
  }
}
