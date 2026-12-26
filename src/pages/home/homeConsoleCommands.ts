import type React from 'react'
import { persistTunerVisibility } from '@/features/tuner/tunerStorage'
import type { PowerMode } from '@/hooks/usePowerManager'
import type { CameraAngles } from '@/features/scene/cameraMath'
import { GEOMETRY_MODES, isValidGeometryMode } from '@/features/topologies/config/geometryConfig'
import {
  ANGEL_CONTAINER_STYLES,
  AngelContainerStyle,
  isValidAngelContainer,
} from '@/features/angel/data/angelContainerMeta'
import type {
  DistanceMetric,
  CoordFrame,
  CameraElevation,
} from '@/context/DebugDistanceContext'
import type { ThemeId } from '@/context/ThemeContext'

export interface HomeConsoleTelemetrySnapshot {
  distanceMetric: DistanceMetric
  coordFrame: CoordFrame
  cameraElevation: CameraElevation
  powerMode: PowerMode
  targetFps: number | null
  targetDpr: number | [number, number]
  isSleeping: boolean
}

export interface HomeConsoleCommandDeps {
  setIsTunerVisible: React.Dispatch<React.SetStateAction<boolean>>
  setIsAnimationPaused: React.Dispatch<React.SetStateAction<boolean>>
  isAnimationPausedRef: React.MutableRefObject<boolean>
  handleModeChange: (mode: (typeof GEOMETRY_MODES)[number]['id']) => void
  setAngelContainer: (style: AngelContainerStyle) => void
  toggleDistance: () => void
  setShowDistance: (show: boolean) => void
  setDistanceMetric: (metric: DistanceMetric) => void
  toggleDistanceMetric: () => void
  toggleCoordinates: () => void
  setShowCoordinates: (show: boolean) => void
  setCoordFrame: (frame: CoordFrame) => void
  toggleCoordFrame: () => void
  setCameraElevation: (elevation: CameraElevation) => void
  toggleCameraElevation: () => void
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
  getTelemetry: () => HomeConsoleTelemetrySnapshot
}

export interface HomeConsoleCommands {
  tuner: (show?: boolean) => void
  showTuner: () => void
  hideTuner: () => void
  pause: (paused?: boolean) => void
  togglePause: () => void
  isPaused: () => boolean
  setGeo: (mode: string) => void
  geoList: () => void
  setAngelContainer: (style: string) => void
  angelContainer: (style: string) => void
  angelContainers: () => void
  toggleDistance: () => void
  showDistance: (show?: boolean) => void
  setDistanceMetric: (metric: string) => void
  toggleDistanceMetric: () => void
  distanceMetric: () => DistanceMetric
  toggleCoords: () => void
  showCoords: (show?: boolean) => void
  setCoordFrame: (frame: string) => void
  toggleCoordFrame: () => void
  coordFrame: () => CoordFrame
  setCameraElevation: (elev: string) => void
  toggleCameraElevation: () => void
  cameraElevation: () => CameraElevation
  setInspectYaw: (deg: number) => void
  setInspectPitch: (deg: number) => void
  setInspectDistance: (dist: number) => void
  resetCameraAngles: () => void
  cameraAngles: () => CameraAngles
  glitch: () => void
  triggerGlitch: () => void
  setTheme: (id: ThemeId) => void
  setColor: (hex: string, highlight?: string) => void
  setCustomColor: (hex: string, highlight?: string) => void
  lockTheme: (locked?: boolean) => void
  setImageRate: (r: number) => void
  setGlitchInterval: (s: number) => void
  setPowerMode: (mode: PowerMode) => void
  powerMode: () => void
}

export type HomeConsoleWindow = Window & Partial<HomeConsoleCommands>

const LOG_STYLE_OK = 'color: #39ff14'
const LOG_STYLE_BADGE =
  'color: #39ff14; font-weight: bold; background: #1c1b22; padding: 2px 6px; border-radius: 4px;'

/**
 * Creates the full dictionary of Home developer console commands from reactive setter callbacks.
 */
export function createHomeConsoleCommands(deps: HomeConsoleCommandDeps): HomeConsoleCommands {
  const toggleTuner = (show?: boolean) => {
    deps.setIsTunerVisible((prev) => {
      const next = typeof show === 'boolean' ? show : !prev
      persistTunerVisibility(next)
      if (next) {
        console.log('%c[TOPOLOGY TUNER] UNLOCKED', LOG_STYLE_BADGE)
        console.log(
          "Animation menu is now visible in the bottom-right HUD.\nCommands:\n  tuner()                  - Toggle visibility\n  pause(boolean?)          - Pause or resume animation engine\n  togglePause()            - Toggle animation pause\n  isPaused()               - Check animation pause status\n  setGeo(mode)             - Switch topology\n  geoList()                - List all topologies\n  setAngelContainer(style) - Switch Angel 3D container\n  angelContainers()        - List all Angel containers\n  toggleDistance()         - Toggle distance debug labels\n  showDistance(boolean)    - Set distance debug labels\n  setCameraElevation(elev) - Switch camera elevation ('elevated', 'eye-level')\n  toggleCameraElevation()  - Toggle camera elevation\n  hideTuner()              - Hide HUD tuner"
        )
      } else {
        console.log(
          '%c[TOPOLOGY TUNER] HIDDEN',
          'color: #ff007f; font-weight: bold; background: #1c1b22; padding: 2px 6px; border-radius: 4px;'
        )
      }
      return next
    })
  }

  const pauseCmd = (paused?: boolean) => {
    const next = typeof paused === 'boolean' ? paused : true
    deps.setIsAnimationPaused(next)
    console.log(`%c[ANIMATION ENGINE] ${next ? 'PAUSED' : 'RESUMED'}`, LOG_STYLE_BADGE)
  }

  const togglePauseCmd = () => {
    deps.setIsAnimationPaused((prev) => {
      const next = !prev
      console.log(`%c[ANIMATION ENGINE] ${next ? 'PAUSED' : 'RESUMED'}`, LOG_STYLE_BADGE)
      return next
    })
  }

  const setGeo = (mode: string) => {
    if (isValidGeometryMode(mode)) {
      deps.handleModeChange(mode)
      console.log(`%c[TOPOLOGY] Switched to '${mode}'`, LOG_STYLE_OK)
    } else {
      console.warn(`[TOPOLOGY] Invalid mode '${mode}'. Available:`, GEOMETRY_MODES.map((m) => m.id))
    }
  }

  const setAngelContainerCmd = (style: string) => {
    if (isValidAngelContainer(style)) {
      deps.setAngelContainer(style)
      console.log(`%c[ANGEL CONTAINER] Switched to '${style}'`, LOG_STYLE_OK)
    } else {
      console.warn(
        `[ANGEL CONTAINER] Invalid container '${style}'. Available:`,
        ANGEL_CONTAINER_STYLES.map((s) => s.id)
      )
    }
  }

  return {
    tuner: toggleTuner,
    showTuner: () => toggleTuner(true),
    hideTuner: () => toggleTuner(false),
    pause: pauseCmd,
    togglePause: togglePauseCmd,
    isPaused: () => deps.isAnimationPausedRef.current,
    setGeo,
    geoList: () =>
      console.table(GEOMETRY_MODES.map((m) => ({ id: m.id, name: m.name, description: m.description }))),
    setAngelContainer: setAngelContainerCmd,
    angelContainer: setAngelContainerCmd,
    angelContainers: () =>
      console.table(
        ANGEL_CONTAINER_STYLES.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
        }))
      ),
    toggleDistance: deps.toggleDistance,
    showDistance: (show?: boolean) => deps.setShowDistance(typeof show === 'boolean' ? show : true),
    setDistanceMetric: (metric: string) => {
      if (metric === 'depth' || metric === 'euclid') {
        deps.setDistanceMetric(metric)
        console.log(`%c[DISTANCE METRIC] Switched to '${metric}'`, LOG_STYLE_OK)
      } else {
        console.warn(`[DISTANCE METRIC] Invalid metric '${metric}'. Available: 'euclid', 'depth'`)
      }
    },
    toggleDistanceMetric: () => {
      deps.toggleDistanceMetric()
      console.log('%c[DISTANCE METRIC] Toggled metric', LOG_STYLE_OK)
    },
    distanceMetric: () => deps.getTelemetry().distanceMetric,
    toggleCoords: deps.toggleCoordinates,
    showCoords: (show?: boolean) => deps.setShowCoordinates(typeof show === 'boolean' ? show : true),
    setCoordFrame: (frame: string) => {
      if (frame === 'view' || frame === 'world') {
        deps.setCoordFrame(frame)
        console.log(`%c[COORD FRAME] Switched to '${frame}'`, LOG_STYLE_OK)
      } else {
        console.warn(`[COORD FRAME] Invalid frame '${frame}'. Available: 'view', 'world'`)
      }
    },
    toggleCoordFrame: () => {
      deps.toggleCoordFrame()
      console.log('%c[COORD FRAME] Toggled coordinate frame', LOG_STYLE_OK)
    },
    coordFrame: () => deps.getTelemetry().coordFrame,
    setCameraElevation: (elev: string) => {
      if (elev === 'eye-level' || elev === 'elevated') {
        deps.setCameraElevation(elev)
        console.log(`%c[CAMERA ELEVATION] Switched to '${elev}'`, LOG_STYLE_OK)
      } else {
        console.warn(`[CAMERA ELEVATION] Invalid elevation '${elev}'. Available: 'elevated', 'eye-level'`)
      }
    },
    toggleCameraElevation: () => {
      deps.toggleCameraElevation()
      console.log('%c[CAMERA ELEVATION] Toggled camera elevation', LOG_STYLE_OK)
    },
    cameraElevation: () => deps.getTelemetry().cameraElevation,
    setInspectYaw: (deg: number) => {
      deps.setCameraAngles((prev) => ({ ...prev, yaw: deg }))
      console.log(`%c[CAMERA INSPECT] Yaw set to ${deg}°`, LOG_STYLE_OK)
    },
    setInspectPitch: (deg: number) => {
      deps.setCameraAngles((prev) => ({ ...prev, pitch: deg }))
      console.log(`%c[CAMERA INSPECT] Pitch set to ${deg}°`, LOG_STYLE_OK)
    },
    setInspectDistance: (dist: number) => {
      deps.setCameraAngles((prev) => ({ ...prev, distance: dist }))
      console.log(`%c[CAMERA INSPECT] Distance set to ${dist}`, LOG_STYLE_OK)
    },
    resetCameraAngles: () => {
      deps.handleResetCameraAngles()
      console.log('%c[CAMERA INSPECT] Reset camera angles to default view', LOG_STYLE_OK)
    },
    cameraAngles: () => deps.cameraAnglesRef.current,
    glitch: deps.handleTriggerGlitchBurst,
    triggerGlitch: deps.handleTriggerGlitchBurst,
    setTheme: deps.setTheme,
    setColor: (hex: string, highlight?: string) => deps.setCustomColor(hex, highlight),
    setCustomColor: (hex: string, highlight?: string) => deps.setCustomColor(hex, highlight),
    lockTheme: (locked?: boolean) =>
      deps.setIsThemeLocked((prev: boolean) => (typeof locked === 'boolean' ? locked : !prev)),
    setImageRate: (r: number) => deps.setGlitchImageRate(Math.max(0, Math.min(1, r))),
    setGlitchInterval: (s: number) => deps.setGlitchInterval(Math.max(1, s)),
    setPowerMode: (mode: PowerMode) => deps.setPowerMode(mode),
    powerMode: () => {
      const snap = deps.getTelemetry()
      console.log(
        `%c[POWER MODE] ${snap.powerMode.toUpperCase()}`,
        'color: #39ff14; font-weight: bold;',
        `\nTarget FPS: ${snap.targetFps ? `${snap.targetFps} FPS` : 'Uncapped (Native)'}\nTarget DPR: ${Array.isArray(snap.targetDpr) ? snap.targetDpr.join('-') : snap.targetDpr}\nStatus: ${snap.isSleeping ? 'Sleeping (Background Tab)' : 'Active'}`
      )
    },
  }
}
