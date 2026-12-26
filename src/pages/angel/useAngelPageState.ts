import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_ANGEL_CONFIG,
  type AngelAvatarConfig,
} from '@/features/angel/data/angelCatalog'
import {
  encodeAngelConfig,
  persistAngelConfig,
  randomizeAngelConfig,
  readInitialAngelConfig,
} from '@/features/angel/data/angelConfig'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'

/**
 * Manages `/angel` avatar customization state, URL/localStorage persistence,
 * share-link clipboard feedback, and PNG snapshot export.
 */
export function useAngelPageState(queryParams: Record<string, string>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const [config, setConfig] = useState<AngelAvatarConfig>(() =>
    readInitialAngelConfig(queryParams?.a)
  )
  const [focusPreset, setFocusPreset] = useState<CameraFocusPreset>('full')
  const [focusSeq, setFocusSeq] = useState(0)
  const [isTurntableActive, setIsTurntableActive] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    persistAngelConfig(config)
  }, [config])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const handleCopyLink = useCallback(() => {
    const encoded = encodeAngelConfig(config)
    const shareUrl = `${window.location.origin}/#/angel?a=${encoded}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {})
    }
    window.location.hash = `#/angel?a=${encoded}`
    setCopiedLink(true)
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null
      setCopiedLink(false)
    }, 1800)
  }, [config])

  const handleSavePng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.download = 'angel-builder.png'
    link.href = dataUrl
    link.click()
  }, [])

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_ANGEL_CONFIG)
  }, [])

  const handleRandomize = useCallback(() => {
    setConfig((prev) => randomizeAngelConfig(prev.containerStyle))
  }, [])

  const handleFocusChange = useCallback((preset: CameraFocusPreset) => {
    setFocusPreset(preset)
    setFocusSeq((n) => n + 1)
  }, [])

  const handleToggleTurntable = useCallback(() => {
    setIsTurntableActive((prev) => !prev)
  }, [])

  return {
    canvasRef,
    config,
    setConfig,
    focusPreset,
    focusSeq,
    setFocusPreset,
    handleFocusChange,
    isTurntableActive,
    copiedLink,
    handleCopyLink,
    handleSavePng,
    handleReset,
    handleRandomize,
    handleToggleTurntable,
  }
}
