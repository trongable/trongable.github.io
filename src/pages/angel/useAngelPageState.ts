import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import {
  DEFAULT_ANGEL_SCENE_PARAMS,
  persistAngelBackdropMode,
  persistAngelCustomHex,
  persistAngelHudSurfaceMode,
  persistAngelThemeId,
  readInitialAngelBackdropMode,
  readInitialAngelCustomHex,
  readInitialAngelHudSurfaceMode,
  readInitialAngelThemeId,
  resolveAngelTheme,
  type AngelSceneParams,
  type AngelThemeId,
} from '@/features/angel/data/angelTunerConfig'
import {
  TAB_FOCUS_MAP,
  type CustomizeTabCategory,
} from '@/features/angel/data/angelStudioTabs'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'
import { normalizeHex } from '@/utils/colorUtils'

/**
 * Manages `/angel` avatar customization state, URL/localStorage persistence,
 * share-link clipboard feedback, PNG snapshot export, lighting params, and
 * page-specific pastel landscape themes.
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
  const [activeTab, setActiveTab] = useState<CustomizeTabCategory>('body')
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false)

  const [angelParams, setAngelParams] = useState<AngelSceneParams>(() => ({
    ...DEFAULT_ANGEL_SCENE_PARAMS,
    backdropMode: readInitialAngelBackdropMode(),
    hudSurfaceMode: readInitialAngelHudSurfaceMode(),
  }))
  const [angelThemeId, setAngelThemeId] = useState<AngelThemeId>(() => readInitialAngelThemeId())
  const [angelCustomHex, setAngelCustomHex] = useState<string>(() => readInitialAngelCustomHex())

  const activeAngelTheme = useMemo(
    () =>
      resolveAngelTheme(
        angelThemeId,
        angelCustomHex,
        angelParams.backdropMode,
        angelParams.hudSurfaceMode
      ),
    [angelThemeId, angelCustomHex, angelParams.backdropMode, angelParams.hudSurfaceMode]
  )

  useEffect(() => {
    persistAngelConfig(config)
  }, [config])

  useEffect(() => {
    persistAngelThemeId(angelThemeId)
  }, [angelThemeId])

  useEffect(() => {
    persistAngelCustomHex(angelCustomHex)
  }, [angelCustomHex])

  useEffect(() => {
    persistAngelBackdropMode(angelParams.backdropMode)
  }, [angelParams.backdropMode])

  useEffect(() => {
    persistAngelHudSurfaceMode(angelParams.hudSurfaceMode)
  }, [angelParams.hudSurfaceMode])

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

  const handleSetSheetCollapsed = useCallback(
    (collapsed: boolean) => {
      setIsSheetCollapsed(collapsed)
      if (collapsed) {
        handleFocusChange('full')
      }
    },
    [handleFocusChange]
  )

  const handleSelectTab = useCallback(
    (tab: CustomizeTabCategory) => {
      if (activeTab === tab) {
        const nextCollapsed = !isSheetCollapsed
        setIsSheetCollapsed(nextCollapsed)
        handleFocusChange(nextCollapsed ? 'full' : TAB_FOCUS_MAP[tab])
        return
      }
      setActiveTab(tab)
      setIsSheetCollapsed(false)
      handleFocusChange(TAB_FOCUS_MAP[tab])
    },
    [activeTab, isSheetCollapsed, handleFocusChange]
  )

  const handleToggleSheetCollapsed = useCallback(() => {
    const nextCollapsed = !isSheetCollapsed
    setIsSheetCollapsed(nextCollapsed)
    if (nextCollapsed) {
      handleFocusChange('full')
    }
  }, [isSheetCollapsed, handleFocusChange])

  const handleAngelParamChange = useCallback(
    <K extends keyof AngelSceneParams>(key: K, val: AngelSceneParams[K]) => {
      setAngelParams((prev) => ({ ...prev, [key]: val }))
    },
    []
  )

  const handleResetAngelParams = useCallback(() => {
    setAngelParams(DEFAULT_ANGEL_SCENE_PARAMS)
  }, [])

  const handleAngelThemeChange = useCallback((id: AngelThemeId) => {
    setAngelThemeId(id)
  }, [])

  const handleAngelCustomColorChange = useCallback((primaryHex: string) => {
    const normalized = normalizeHex(primaryHex)
    if (!normalized) return
    setAngelCustomHex(normalized)
    setAngelThemeId('custom')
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
    activeTab,
    isSheetCollapsed,
    setIsSheetCollapsed: handleSetSheetCollapsed,
    handleSelectTab,
    handleToggleSheetCollapsed,
    handleCopyLink,
    handleSavePng,
    handleReset,
    handleRandomize,
    handleToggleTurntable,
    angelParams,
    handleAngelParamChange,
    handleResetAngelParams,
    angelThemeId,
    handleAngelThemeChange,
    handleAngelCustomColorChange,
    activeAngelTheme,
  }
}
