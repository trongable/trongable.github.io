import { useState, useEffect } from 'react'
import { GEOMETRY_MODES } from '@/features/topologies/config/geometryConfig'
import { useAngelContainer } from '@/features/angel/AngelContainerContext'
import type { AngelContainerStyle } from '@/features/angel/angelContainerMeta'
import {
  useDebugDistance,
  DistanceMetric,
  CoordFrame,
  CameraElevation,
} from '@/context/DebugDistanceContext'
import {
  computeHighlightColor,
  isValidHex,
  normalizeHex,
  getContrastRatio,
} from '@/utils/colorUtils'
import { useTuner } from '@/features/tuner/TunerContext'
import type { TunerProps, TunerTabId } from '@/features/tuner/tunerTypes'

type UseTunerBindingsInput = Pick<
  TunerProps,
  | 'activeMode'
  | 'onModeChange'
  | 'currentThemePrimary'
  | 'currentThemeHighlight'
  | 'onCustomColorChange'
  | 'angelContainer'
  | 'onAngelContainerChange'
  | 'showDistance'
  | 'onToggleShowDistance'
  | 'distanceMetric'
  | 'onDistanceMetricChange'
  | 'showCoordinates'
  | 'onToggleShowCoordinates'
  | 'coordFrame'
  | 'onCoordFrameChange'
  | 'cameraElevation'
  | 'onCameraElevationChange'
>

export function deriveTunerPalette(
  customHexInput: string,
  currentThemePrimary?: string,
  currentThemeHighlight?: string
): { activePrimaryHex: string; autoHighlightHex: string; contrastRatio: number } {
  const normalizedInput = isValidHex(customHexInput) ? normalizeHex(customHexInput) : null
  const activePrimaryHex = normalizedInput || currentThemePrimary || '#e2f872'
  const autoHighlightHex = currentThemeHighlight || computeHighlightColor(activePrimaryHex)
  const contrastRatio = getContrastRatio(autoHighlightHex, '#1c1b22')
  return { activePrimaryHex, autoHighlightHex, contrastRatio }
}

export function getNextGeometryMode(activeMode: TunerProps['activeMode']) {
  const currentIndex = GEOMETRY_MODES.findIndex((m) => m.id === activeMode)
  const nextIndex = (currentIndex + 1) % GEOMETRY_MODES.length
  return GEOMETRY_MODES[nextIndex].id
}

/**
 * Resolves Tuner local UI state (drawer open/tab, custom hex + WCAG contrast)
 * and merges optional prop overrides with global Angel/DebugDistance contexts.
 */
export function useTunerBindings({
  activeMode = 'halo',
  onModeChange,
  currentThemePrimary,
  currentThemeHighlight,
  onCustomColorChange,
  angelContainer,
  onAngelContainerChange,
  showDistance,
  onToggleShowDistance,
  distanceMetric,
  onDistanceMetricChange,
  showCoordinates,
  onToggleShowCoordinates,
  coordFrame,
  onCoordFrameChange,
  cameraElevation,
  onCameraElevationChange,
}: UseTunerBindingsInput) {
  const { isTerminalOpen } = useTuner()
  const { containerStyle: ctxContainerStyle, setContainerStyle: ctxSetContainerStyle } =
    useAngelContainer()
  const activeAngelContainer = angelContainer ?? ctxContainerStyle
  const handleContainerChange = (style: AngelContainerStyle) => {
    if (onAngelContainerChange) {
      onAngelContainerChange(style)
    } else {
      ctxSetContainerStyle(style)
    }
  }

  const {
    showDistance: ctxShowDistance,
    toggleDistance: ctxToggleDistance,
    distanceMetric: ctxDistanceMetric,
    setDistanceMetric: ctxSetDistanceMetric,
    showCoordinates: ctxShowCoords,
    toggleCoordinates: ctxToggleCoordinates,
    coordFrame: ctxCoordFrame,
    setCoordFrame: ctxSetCoordFrame,
    cameraElevation: ctxCameraElevation,
    setCameraElevation: ctxSetCameraElevation,
  } = useDebugDistance()

  const activeShowDistance = typeof showDistance === 'boolean' ? showDistance : ctxShowDistance
  const activeDistanceMetric = distanceMetric ?? ctxDistanceMetric ?? 'euclid'
  const activeShowCoords = typeof showCoordinates === 'boolean' ? showCoordinates : ctxShowCoords
  const activeCoordFrame = coordFrame ?? ctxCoordFrame ?? 'view'
  const activeCameraElevation = cameraElevation ?? ctxCameraElevation ?? 'elevated'

  const handleToggleDistance = () => {
    if (onToggleShowDistance) {
      onToggleShowDistance(!activeShowDistance)
    } else {
      ctxToggleDistance()
    }
  }

  const handleSetMetric = (metric: DistanceMetric) => {
    if (onDistanceMetricChange) {
      onDistanceMetricChange(metric)
    } else {
      ctxSetDistanceMetric(metric)
    }
  }

  const handleToggleCoords = () => {
    if (onToggleShowCoordinates) {
      onToggleShowCoordinates(!activeShowCoords)
    } else {
      ctxToggleCoordinates()
    }
  }

  const handleSetCoordFrame = (frame: CoordFrame) => {
    if (onCoordFrameChange) {
      onCoordFrameChange(frame)
    } else {
      ctxSetCoordFrame(frame)
    }
  }

  const handleSetCameraElevation = (elevation: CameraElevation) => {
    if (onCameraElevationChange) {
      onCameraElevationChange(elevation)
    } else {
      ctxSetCameraElevation(elevation)
    }
  }

  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<TunerTabId>('geo')
  const [customHexInput, setCustomHexInput] = useState<string>(
    () => currentThemePrimary || '#e2f872'
  )

  useEffect(() => {
    if (currentThemePrimary) {
      setCustomHexInput(currentThemePrimary)
    }
  }, [currentThemePrimary])

  const handleHexChange = (val: string) => {
    setCustomHexInput(val)
    if (isValidHex(val)) {
      const normalized = normalizeHex(val)
      if (normalized) {
        onCustomColorChange?.(normalized)
      }
    }
  }

  const { activePrimaryHex, autoHighlightHex, contrastRatio } = deriveTunerPalette(
    customHexInput,
    currentThemePrimary,
    currentThemeHighlight
  )

  const handleCycle = () => {
    if (!onModeChange) return
    onModeChange(getNextGeometryMode(activeMode))
  }

  const currentMeta = GEOMETRY_MODES.find((m) => m.id === activeMode) || GEOMETRY_MODES[0]

  return {
    isTerminalOpen,
    isOpen,
    setIsOpen,
    activeTab,
    setActiveTab,
    customHexInput,
    handleHexChange,
    activePrimaryHex,
    autoHighlightHex,
    contrastRatio,
    handleCycle,
    currentMeta,
    activeAngelContainer,
    handleContainerChange,
    activeShowDistance,
    handleToggleDistance,
    activeDistanceMetric,
    handleSetMetric,
    activeShowCoords,
    handleToggleCoords,
    activeCoordFrame,
    handleSetCoordFrame,
    activeCameraElevation,
    handleSetCameraElevation,
  }
}
