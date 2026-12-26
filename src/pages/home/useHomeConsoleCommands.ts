import type React from 'react'
import { useEffect, useRef } from 'react'
import type { PowerMode } from '@/hooks/usePowerManager'
import type { CameraAngles } from '@/features/scene/cameraMath'
import { GEOMETRY_MODES } from '@/features/topologies/config/geometryConfig'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'
import type {
  DistanceMetric,
  CoordFrame,
  CameraElevation,
} from '@/context/DebugDistanceContext'
import type { ThemeId } from '@/context/ThemeContext'
import { createHomeConsoleCommands } from '@/pages/home/homeConsoleCommands'

interface UseHomeConsoleCommandsOptions {
  setIsTunerVisible: React.Dispatch<React.SetStateAction<boolean>>
  setIsAnimationPaused: React.Dispatch<React.SetStateAction<boolean>>
  isAnimationPausedRef: React.MutableRefObject<boolean>
  handleModeChange: (mode: (typeof GEOMETRY_MODES)[number]['id']) => void
  setAngelContainer: (style: AngelContainerStyle) => void
  toggleDistance: () => void
  setShowDistance: (show: boolean) => void
  setDistanceMetric: (metric: DistanceMetric) => void
  toggleDistanceMetric: () => void
  distanceMetric: DistanceMetric
  toggleCoordinates: () => void
  setShowCoordinates: (show: boolean) => void
  setCoordFrame: (frame: CoordFrame) => void
  toggleCoordFrame: () => void
  coordFrame: CoordFrame
  setCameraElevation: (elevation: CameraElevation) => void
  toggleCameraElevation: () => void
  cameraElevation: CameraElevation
  setCameraAngles: React.Dispatch<React.SetStateAction<CameraAngles>>
  cameraAnglesRef: React.MutableRefObject<CameraAngles>
  handleResetCameraAngles: () => void
  handleTriggerGlitchBurst: () => void
  setTheme: (id: ThemeId) => void
  setCustomColor: (hex: string, highlight?: string) => void
  setIsThemeLocked: React.Dispatch<React.SetStateAction<boolean>>
  setGlitchImageRate: (rate: number) => void
  setGlitchInterval: (seconds: number) => void
  setPowerMode: (mode: PowerMode) => void
  powerMode: PowerMode
  targetFps: number | null
  targetDpr: number | [number, number]
  isSleeping: boolean
}

/**
 * Registers secret developer console commands on `window` (`tuner()`, `pause()`,
 * `setGeo()`, `setAngelContainer()`, etc.) and cleans them up on unmount.
 */
export function useHomeConsoleCommands(opts: UseHomeConsoleCommandsOptions): void {
  const {
    setIsTunerVisible,
    setIsAnimationPaused,
    isAnimationPausedRef,
    handleModeChange,
    setAngelContainer,
    toggleDistance,
    setShowDistance,
    setDistanceMetric,
    toggleDistanceMetric,
    distanceMetric,
    toggleCoordinates,
    setShowCoordinates,
    setCoordFrame,
    toggleCoordFrame,
    coordFrame,
    setCameraElevation,
    toggleCameraElevation,
    cameraElevation,
    setCameraAngles,
    cameraAnglesRef,
    handleResetCameraAngles,
    handleTriggerGlitchBurst,
    setTheme,
    setCustomColor,
    setIsThemeLocked,
    setGlitchImageRate,
    setGlitchInterval,
    setPowerMode,
    powerMode,
    targetFps,
    targetDpr,
    isSleeping,
  } = opts

  const telemetryRef = useRef({
    distanceMetric,
    coordFrame,
    cameraElevation,
    powerMode,
    targetFps,
    targetDpr,
    isSleeping,
  })
  telemetryRef.current = {
    distanceMetric,
    coordFrame,
    cameraElevation,
    powerMode,
    targetFps,
    targetDpr,
    isSleeping,
  }

  useEffect(() => {
    const commands = createHomeConsoleCommands({
      setIsTunerVisible,
      setIsAnimationPaused,
      isAnimationPausedRef,
      handleModeChange,
      setAngelContainer,
      toggleDistance,
      setShowDistance,
      setDistanceMetric,
      toggleDistanceMetric,
      toggleCoordinates,
      setShowCoordinates,
      setCoordFrame,
      toggleCoordFrame,
      setCameraElevation,
      toggleCameraElevation,
      setCameraAngles,
      cameraAnglesRef,
      handleResetCameraAngles,
      handleTriggerGlitchBurst,
      setTheme,
      setCustomColor,
      setIsThemeLocked,
      setGlitchImageRate,
      setGlitchInterval,
      setPowerMode,
      getTelemetry: () => telemetryRef.current,
    })

    const win = window as unknown as Record<string, unknown>
    Object.assign(win, commands)

    return () => {
      Object.keys(commands).forEach((key) => {
        delete win[key]
      })
    }
  }, [
    setIsTunerVisible,
    setIsAnimationPaused,
    isAnimationPausedRef,
    handleModeChange,
    setAngelContainer,
    toggleDistance,
    setShowDistance,
    setDistanceMetric,
    toggleDistanceMetric,
    setShowCoordinates,
    toggleCoordinates,
    setCoordFrame,
    toggleCoordFrame,
    setCameraElevation,
    toggleCameraElevation,
    setCameraAngles,
    cameraAnglesRef,
    handleResetCameraAngles,
    handleTriggerGlitchBurst,
    setTheme,
    setCustomColor,
    setIsThemeLocked,
    setGlitchImageRate,
    setGlitchInterval,
    setPowerMode,
  ])
}
