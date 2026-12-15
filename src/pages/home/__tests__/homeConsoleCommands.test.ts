import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  createHomeConsoleCommands,
  type HomeConsoleCommandDeps,
  type HomeConsoleTelemetrySnapshot,
} from '@/pages/home/homeConsoleCommands'
import type { CameraAngles } from '@/features/scene/cameraMath'

vi.mock('@/features/tuner/tunerStorage', () => ({
  persistTunerVisibility: vi.fn(),
}))

function createDeps(): HomeConsoleCommandDeps {
  const isPausedRef = { current: false }
  const cameraAnglesRef = { current: { yaw: 0, pitch: 25, distance: 6 } as CameraAngles }

  return {
    setIsTunerVisible: vi.fn((updater) =>
      typeof updater === 'function' ? updater(false) : updater
    ),
    setIsAnimationPaused: vi.fn((updater) =>
      typeof updater === 'function' ? updater(isPausedRef.current) : updater
    ),
    isAnimationPausedRef: isPausedRef,
    handleModeChange: vi.fn(),
    setAngelContainer: vi.fn(),
    toggleDistance: vi.fn(),
    setShowDistance: vi.fn(),
    setDistanceMetric: vi.fn(),
    toggleDistanceMetric: vi.fn(),
    toggleCoordinates: vi.fn(),
    setShowCoordinates: vi.fn(),
    setCoordFrame: vi.fn(),
    toggleCoordFrame: vi.fn(),
    setCameraElevation: vi.fn(),
    toggleCameraElevation: vi.fn(),
    setCameraAngles: vi.fn((updater) =>
      typeof updater === 'function' ? updater(cameraAnglesRef.current) : updater
    ),
    cameraAnglesRef,
    handleResetCameraAngles: vi.fn(),
    handleTriggerGlitchBurst: vi.fn(),
    setTheme: vi.fn(),
    setCustomColor: vi.fn(),
    setIsThemeLocked: vi.fn((updater) => (typeof updater === 'function' ? updater(false) : updater)),
    setGlitchImageRate: vi.fn(),
    setGlitchInterval: vi.fn(),
    setPowerMode: vi.fn(),
    getTelemetry: vi.fn<() => HomeConsoleTelemetrySnapshot>(() => ({
      distanceMetric: 'euclid',
      coordFrame: 'world',
      cameraElevation: 'elevated',
      powerMode: 'standard',
      targetFps: null,
      targetDpr: [1, 2],
      isSleeping: false,
    })),
  }
}

describe('createHomeConsoleCommands', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('handles valid and invalid topology, container, metric, frame, and elevation commands', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const tableSpy = vi.spyOn(console, 'table').mockImplementation(() => {})
    const deps = createDeps()
    const cmds = createHomeConsoleCommands(deps)

    cmds.setGeo('helix')
    expect(deps.handleModeChange).toHaveBeenCalledWith('helix')
    cmds.setGeo('invalid-geo')
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid mode'), expect.any(Array))
    cmds.geoList()

    cmds.setAngelContainer('crystal')
    expect(deps.setAngelContainer).toHaveBeenCalledWith('crystal')
    cmds.angelContainer('bad-container')
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid container'), expect.any(Array))
    cmds.angelContainers()
    expect(tableSpy).toHaveBeenCalledTimes(2)

    cmds.setDistanceMetric('depth')
    expect(deps.setDistanceMetric).toHaveBeenCalledWith('depth')
    cmds.setDistanceMetric('bad')
    cmds.toggleDistanceMetric()
    expect(deps.toggleDistanceMetric).toHaveBeenCalledTimes(1)
    expect(cmds.distanceMetric()).toBe('euclid')

    cmds.setCoordFrame('view')
    expect(deps.setCoordFrame).toHaveBeenCalledWith('view')
    cmds.setCoordFrame('bad')
    cmds.toggleCoordFrame()
    expect(deps.toggleCoordFrame).toHaveBeenCalledTimes(1)
    expect(cmds.coordFrame()).toBe('world')

    cmds.setCameraElevation('eye-level')
    expect(deps.setCameraElevation).toHaveBeenCalledWith('eye-level')
    cmds.setCameraElevation('bad')
    cmds.toggleCameraElevation()
    expect(deps.toggleCameraElevation).toHaveBeenCalledTimes(1)
    expect(cmds.cameraElevation()).toBe('elevated')
    expect(logSpy).toHaveBeenCalled()
  })

  it('clamps glitch parameters, delegates camera inspection, and logs powerMode telemetry', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const deps = createDeps()
    const cmds = createHomeConsoleCommands(deps)

    cmds.showTuner()
    cmds.hideTuner()
    cmds.pause()
    cmds.pause(false)
    cmds.togglePause()
    expect(cmds.isPaused()).toBe(false)

    cmds.showDistance()
    cmds.showDistance(false)
    expect(deps.setShowDistance).toHaveBeenNthCalledWith(1, true)
    expect(deps.setShowDistance).toHaveBeenNthCalledWith(2, false)

    cmds.showCoords()
    cmds.showCoords(false)
    expect(deps.setShowCoordinates).toHaveBeenNthCalledWith(1, true)
    expect(deps.setShowCoordinates).toHaveBeenNthCalledWith(2, false)

    cmds.setInspectYaw(90)
    cmds.setInspectPitch(-15)
    cmds.setInspectDistance(8.5)
    cmds.resetCameraAngles()
    expect(deps.handleResetCameraAngles).toHaveBeenCalledTimes(1)
    expect(cmds.cameraAngles()).toEqual({ yaw: 0, pitch: 25, distance: 6 })

    cmds.setImageRate(2.5)
    expect(deps.setGlitchImageRate).toHaveBeenCalledWith(1)
    cmds.setImageRate(-0.5)
    expect(deps.setGlitchImageRate).toHaveBeenCalledWith(0)
    cmds.setGlitchInterval(0.2)
    expect(deps.setGlitchInterval).toHaveBeenCalledWith(1)

    cmds.setColor('#39ff14', '#ffffff')
    expect(deps.setCustomColor).toHaveBeenCalledWith('#39ff14', '#ffffff')
    cmds.lockTheme(true)
    expect(deps.setIsThemeLocked).toHaveBeenCalledTimes(1)

    cmds.powerMode()
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining('[POWER MODE] STANDARD'),
      expect.any(String),
      expect.stringContaining('Active')
    )
  })
})
