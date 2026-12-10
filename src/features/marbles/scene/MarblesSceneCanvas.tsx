import React, { Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import { ParticleField } from '@/features/scene/ParticleField'
import { FloorCursorState, MeshFloor } from '@/features/marbles/scene/MeshFloor'
import { MarbleCascade, MarblePovTelemetry } from '@/features/marbles/scene/MarbleCascade'
import { SkateparkArena } from '@/features/marbles/scene/SkateparkArena'
import { createPadMaterial } from '@/features/marbles/shaders/skateparkShaders'
import { MARBLE_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
import { useMarblesPinchGesture } from '@/features/marbles/hooks/useMarblesPinchGesture'
import {
  MarblePovOrbitState,
  POV_CAMERA_DISTANCE,
  POV_DEFAULT_PITCH,
  clampPovPitch,
  computeLowerThirdLookTarget,
  computeRubberBandPitch,
  computeTravelBehindYaw,
  stepPovAutoCenterYaw,
  unwrapShortestAngle,
  useMarblePovOrbit,
} from '@/features/marbles/hooks/useMarblePovOrbit'

export interface MarblesSceneCanvasProps {
  theme: ThemeColor
  marbleSpecs?: MarbleSpec[]
  dropTrigger?: number
  marblesParams?: MarblesSceneParams
  targetFps?: number | null
  targetDpr?: number | [number, number]
  isSleeping?: boolean
  isPaused?: boolean
  isGlitching?: boolean
  isArenaZoomed?: boolean
  isSkateparkActive?: boolean
  skateparkSeed?: number
  focusedMarbleIndex?: number | null
  isBulletTime?: boolean
  isMachinimaMode?: boolean
  onSelectPovMarble?: (idx: number) => void
  onCyclePovMarble?: (delta: -1 | 1) => void
  onExitPov?: () => void
  onExitMachinima?: () => void
  onPinchOut?: () => void
  onPinchIn?: () => void
  onSkyHorizonChange?: (percentFromTop: number) => void
}

const NORMAL_CAM_POS = new THREE.Vector3(0, 0.9, 8.4)
const NORMAL_LOOK_AT = new THREE.Vector3(0, -0.7, -0.6)
const ARENA_LOOK_AT = new THREE.Vector3(0, -1.65, -2.3)
const REF_VIEWPORT_HEIGHT = 2 * Math.tan((46 * Math.PI) / 360) * 8.4
const MARBLES_CAMERA_CONFIG = {
  position: [0, 0.9, 8.4] as [number, number, number],
  fov: 46,
  near: 0.1,
  far: 120,
}
const MARBLES_GL_CONFIG = {
  antialias: true,
  powerPreference: 'high-performance' as const,
  toneMapping: THREE.NoToneMapping,
}
const SCENE_BG_COLOR: [string] = ['#1c1b22']

const MarblesCameraRig: React.FC<{
  isArenaZoomed: boolean
  isSkateparkActive: boolean
  isPaused: boolean
  aspect: number
  focusedMarbleIndex: number | null
  isBulletTime: boolean
  povTelemetryRef: React.RefObject<MarblePovTelemetry>
  orbitRef: React.RefObject<MarblePovOrbitState>
  onSkyHorizonChange?: (percentFromTop: number) => void
}> = ({
  isArenaZoomed,
  isSkateparkActive,
  isPaused,
  aspect,
  focusedMarbleIndex,
  isBulletTime,
  povTelemetryRef,
  orbitRef,
  onSkyHorizonChange,
}) => {
  const { camera } = useThree()
  const lookAtRef = useRef(new THREE.Vector3(0, -0.7, -0.6))
  const targetPosRef = useRef(new THREE.Vector3(0, 0.9, 8.4))
  const horizonProbeRef = useRef(new THREE.Vector3())
  const lastHorizonPctRef = useRef<number>(-1)
  const delayRef = useRef(0)
  const prevZoomedRef = useRef(isArenaZoomed)
  const prevFocusedRef = useRef<number | null>(null)
  const povLagOffsetRef = useRef(new THREE.Vector3())
  const povDistanceRef = useRef(POV_CAMERA_DISTANCE)
  const povTargetFocusRef = useRef(new THREE.Vector3())
  const povMarbleFocusRef = useRef(new THREE.Vector3())
  const povLowerThirdWeightRef = useRef(0)

  const reportSkyHorizon = () => {
    if (!onSkyHorizonChange) return
    const skyCutoffZ = isSkateparkActive ? -28 : -14
    horizonProbeRef.current.set(0, MARBLE_FLOOR_Y, skyCutoffZ)
    horizonProbeRef.current.project(camera)
    const pct = THREE.MathUtils.clamp(
      Math.round((0.5 - horizonProbeRef.current.y * 0.5) * 1000) / 10,
      12,
      75
    )
    if (Math.abs(pct - lastHorizonPctRef.current) >= 0.5) {
      lastHorizonPctRef.current = pct
      onSkyHorizonChange(pct)
    }
  }

  React.useEffect(() => {
    camera.lookAt(lookAtRef.current)
    camera.updateMatrixWorld?.()
    reportSkyHorizon()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, aspect, isArenaZoomed, isSkateparkActive])

  useFrame((_, delta) => {
    if (isPaused) return
    const dt = Math.min(delta, 0.05)

    if (focusedMarbleIndex !== null) {
      const telemetry = povTelemetryRef.current
      const orbit = orbitRef.current
      if (telemetry && orbit) {
        const focusTargetY = telemetry.y + telemetry.radius * 0.35
        povTargetFocusRef.current.set(telemetry.x, focusTargetY, telemetry.z)

        if (prevFocusedRef.current !== focusedMarbleIndex) {
          const dxCam = camera.position.x - telemetry.x
          const dzCam = camera.position.z - telemetry.z
          const dyCam = camera.position.y - focusTargetY
          const fallbackYaw = Math.atan2(dxCam, dzCam)
          const desiredYaw = computeTravelBehindYaw(telemetry.vx, telemetry.vz, fallbackYaw)

          if (prevFocusedRef.current === null) {
            const horizDist = Math.hypot(dxCam, dzCam)
            orbit.yaw = fallbackYaw
            orbit.rawPitch = clampPovPitch(Math.atan2(dyCam, Math.max(0.1, horizDist)))
            povDistanceRef.current = Math.max(
              POV_CAMERA_DISTANCE,
              Math.hypot(dxCam, dyCam, dzCam)
            )
            povLowerThirdWeightRef.current = 0
          } else {
            povLowerThirdWeightRef.current = 1
          }
          orbit.targetYaw = unwrapShortestAngle(orbit.yaw, desiredYaw)
          orbit.targetRawPitch = POV_DEFAULT_PITCH
          orbit.hasManualOffset = false
          orbit.manualIdleSeconds = 0
          povLagOffsetRef.current.copy(lookAtRef.current).sub(povTargetFocusRef.current)
          prevFocusedRef.current = focusedMarbleIndex
        }

        stepPovAutoCenterYaw(orbit, telemetry.vx, telemetry.vz, dt, isBulletTime)

        // Smoothly damp focus lag to zero for zero tracking lag on fast marbles
        povLagOffsetRef.current.x = THREE.MathUtils.damp(povLagOffsetRef.current.x, 0, 7.5, dt)
        povLagOffsetRef.current.y = THREE.MathUtils.damp(povLagOffsetRef.current.y, 0, 7.5, dt)
        povLagOffsetRef.current.z = THREE.MathUtils.damp(povLagOffsetRef.current.z, 0, 7.5, dt)
        povDistanceRef.current = THREE.MathUtils.damp(
          povDistanceRef.current,
          POV_CAMERA_DISTANCE,
          6.5,
          dt
        )
        povLowerThirdWeightRef.current = THREE.MathUtils.damp(
          povLowerThirdWeightRef.current,
          1,
          7.5,
          dt
        )

        const isActivelyPanning = orbit.isDragging || orbit.isWheelPanning
        if (!isActivelyPanning) {
          const clampedTarget = clampPovPitch(orbit.targetRawPitch)
          orbit.targetRawPitch = THREE.MathUtils.damp(
            orbit.targetRawPitch,
            clampedTarget,
            14,
            dt
          )
        }

        orbit.yaw = THREE.MathUtils.damp(orbit.yaw, orbit.targetYaw, isActivelyPanning ? 26 : 8, dt)
        orbit.rawPitch = THREE.MathUtils.damp(
          orbit.rawPitch,
          orbit.targetRawPitch,
          isActivelyPanning ? 26 : 10,
          dt
        )

        const effectivePitch = computeRubberBandPitch(orbit.rawPitch)
        const cosP = Math.cos(effectivePitch)
        const sinP = Math.sin(effectivePitch)
        const dist = povDistanceRef.current

        povMarbleFocusRef.current.copy(povTargetFocusRef.current).add(povLagOffsetRef.current)
        camera.position.set(
          povMarbleFocusRef.current.x + dist * cosP * Math.sin(orbit.yaw),
          Math.max(MARBLE_FLOOR_Y + 0.22, povMarbleFocusRef.current.y + dist * sinP),
          povMarbleFocusRef.current.z + dist * cosP * Math.cos(orbit.yaw)
        )
        const activeFov = (camera as THREE.PerspectiveCamera).fov ?? MARBLES_CAMERA_CONFIG.fov
        computeLowerThirdLookTarget(
          povMarbleFocusRef.current,
          camera.position,
          activeFov,
          lookAtRef.current,
          povLowerThirdWeightRef.current
        )
        camera.lookAt(lookAtRef.current)
        camera.updateMatrixWorld?.()
        reportSkyHorizon()
      }
      return
    }

    prevFocusedRef.current = null

    if (isArenaZoomed !== prevZoomedRef.current) {
      delayRef.current = isArenaZoomed ? 0.12 : 0
      prevZoomedRef.current = isArenaZoomed
    }

    if (delayRef.current > 0) {
      delayRef.current = Math.max(0, delayRef.current - dt)
      return
    }

    if (isArenaZoomed) {
      const portraitExtra = aspect < 1 ? (1 - aspect) * 6.8 : 0
      targetPosRef.current.set(0, 14.0 + portraitExtra * 1.1, 33.5 + portraitExtra * 1.9)
    } else {
      targetPosRef.current.copy(NORMAL_CAM_POS)
    }

    const targetLook = isArenaZoomed ? ARENA_LOOK_AT : NORMAL_LOOK_AT
    const dampSpeed = isArenaZoomed ? 4.2 : 5.4

    const posDelta =
      Math.abs(camera.position.x - targetPosRef.current.x) +
      Math.abs(camera.position.y - targetPosRef.current.y) +
      Math.abs(camera.position.z - targetPosRef.current.z)
    const lookDelta =
      Math.abs(lookAtRef.current.x - targetLook.x) +
      Math.abs(lookAtRef.current.y - targetLook.y) +
      Math.abs(lookAtRef.current.z - targetLook.z)

    if (posDelta < 0.0002 && lookDelta < 0.0002) {
      return
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPosRef.current.x, dampSpeed, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPosRef.current.y, dampSpeed, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPosRef.current.z, dampSpeed, dt)

    lookAtRef.current.x = THREE.MathUtils.damp(lookAtRef.current.x, targetLook.x, dampSpeed, dt)
    lookAtRef.current.y = THREE.MathUtils.damp(lookAtRef.current.y, targetLook.y, dampSpeed, dt)
    lookAtRef.current.z = THREE.MathUtils.damp(lookAtRef.current.z, targetLook.z, dampSpeed, dt)

    camera.lookAt(lookAtRef.current)
    camera.updateMatrixWorld?.()
    reportSkyHorizon()
  })

  return null
}

const MarblesSceneContent: React.FC<{
  theme: ThemeColor
  marbleSpecs?: MarbleSpec[]
  dropTrigger: number
  marblesParams: MarblesSceneParams
  isPaused: boolean
  isGlitching: boolean
  isArenaZoomed: boolean
  isSkateparkActive: boolean
  skateparkSeed: number
  focusedMarbleIndex: number | null
  isBulletTime: boolean
  orbitRef: React.RefObject<MarblePovOrbitState>
  wasOrbitDragRef: React.RefObject<boolean>
  onSelectPovMarble?: (idx: number) => void
  onPovMarbleInteract?: (nativeEvent?: Event) => void
  onTriggerMayhem?: () => void
  onSkyHorizonChange?: (percentFromTop: number) => void
}> = React.memo(({
  theme,
  marbleSpecs,
  dropTrigger,
  marblesParams,
  isPaused,
  isGlitching,
  isArenaZoomed,
  isSkateparkActive,
  skateparkSeed,
  focusedMarbleIndex,
  isBulletTime,
  orbitRef,
  wasOrbitDragRef,
  onSelectPovMarble,
  onPovMarbleInteract,
  onTriggerMayhem,
  onSkyHorizonChange,
}) => {
  const { size, gl, camera } = useThree()
  const cssWidth = size?.width || 1280
  const cssHeight = size?.height || 800
  const aspect = cssWidth / Math.max(1, cssHeight)
  const refViewportWidth = REF_VIEWPORT_HEIGHT * aspect
  const isMobilePortrait = cssWidth < 640 && cssHeight >= cssWidth

  const laneHalfWidth = isMobilePortrait ? Math.max(1.35, refViewportWidth * 0.46) : 4.3
  const floorCursorRef = useRef<FloorCursorState>({ x: 0, z: 0, active: false })
  const povTelemetryRef = useRef<MarblePovTelemetry>({
    index: null,
    x: 0,
    y: MARBLE_FLOOR_Y + 0.3,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 0.3,
  })
  const warmedPadShaderRef = useRef(false)

  // Defer skatepark pad GLSL warmup until post-drop idle so spawning never stalls on shader compile
  useEffect(() => {
    if (
      warmedPadShaderRef.current ||
      isSkateparkActive ||
      typeof window === 'undefined' ||
      !gl?.compile
    ) {
      return
    }
    const runWarmup = () => {
      if (warmedPadShaderRef.current) return
      warmedPadShaderRef.current = true
      try {
        const tempGeo = new THREE.PlaneGeometry(1, 1, 1, 1)
        const tempMat = createPadMaterial(theme, 1.0)
        const tempMesh = new THREE.Mesh(tempGeo, tempMat)
        const tempScene = new THREE.Scene()
        tempScene.add(tempMesh)
        gl.compile(tempScene, camera)
        tempGeo.dispose()
        tempMat.dispose()
      } catch {
        // Ignore in headless/non-WebGL environments
      }
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(runWarmup, { timeout: 2400 })
      return () => win.cancelIdleCallback?.(idleId)
    }
    const timer = window.setTimeout(runWarmup, 2400)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, isSkateparkActive])

  const skateparkLayout = useMemo(
    () => (isSkateparkActive ? generateSkateparkLayout(skateparkSeed) : null),
    [isSkateparkActive, skateparkSeed]
  )

  const handleFloorPointerMove = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    floorCursorRef.current.x = e.point.x
    floorCursorRef.current.z = e.point.z
    floorCursorRef.current.active = true
  }, [])

  const handleFloorPointerOut = useCallback(() => {
    floorCursorRef.current.active = false
  }, [])

  return (
    <>
      <ParticleField count={420} theme={theme} isPaused={isPaused} />
      <MeshFloor
        theme={theme}
        floorY={MARBLE_FLOOR_Y}
        floorCursorRef={floorCursorRef}
        params={marblesParams}
        skateparkActive={isSkateparkActive}
      />
      <mesh
        position={[0, MARBLE_FLOOR_Y, -3]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handleFloorPointerMove}
        onPointerOut={handleFloorPointerOut}
      >
        <planeGeometry args={[48, 42]} />
        <meshBasicMaterial transparent={true} opacity={0} depthWrite={false} />
      </mesh>
      {skateparkLayout && (
        <SkateparkArena
          layout={skateparkLayout}
          theme={theme}
          floorY={MARBLE_FLOOR_Y}
          isPaused={isPaused}
          isBulletTime={isBulletTime}
          floorCursorRef={floorCursorRef}
          params={marblesParams}
        />
      )}
      <MarbleCascade
        theme={theme}
        specs={marbleSpecs}
        dropTrigger={dropTrigger}
        isPaused={isPaused}
        isGlitching={isGlitching}
        floorY={MARBLE_FLOOR_Y}
        laneHalfWidth={laneHalfWidth}
        params={marblesParams}
        floorCursorRef={floorCursorRef}
        mayhemMode={isSkateparkActive}
        ramps={skateparkLayout?.ramps}
        acceleratorPads={skateparkLayout?.pads}
        focusedMarbleIndex={focusedMarbleIndex}
        isBulletTime={isBulletTime}
        povTelemetryRef={povTelemetryRef}
        wasOrbitDragRef={wasOrbitDragRef}
        onSelectPovMarble={onSelectPovMarble}
        onPovMarbleInteract={onPovMarbleInteract}
        onTriggerMayhem={onTriggerMayhem}
      />
      {/* Mounted after MarbleCascade so camera reads up-to-date marble pose in the same frame */}
      <MarblesCameraRig
        isArenaZoomed={isArenaZoomed}
        isSkateparkActive={isSkateparkActive}
        isPaused={isPaused}
        aspect={aspect}
        focusedMarbleIndex={focusedMarbleIndex}
        isBulletTime={isBulletTime}
        povTelemetryRef={povTelemetryRef}
        orbitRef={orbitRef}
        onSkyHorizonChange={onSkyHorizonChange}
      />
    </>
  )
})

export const MarblesSceneCanvas: React.FC<MarblesSceneCanvasProps> = ({
  theme,
  marbleSpecs,
  dropTrigger = 0,
  marblesParams = DEFAULT_MARBLES_PARAMS,
  targetFps = null,
  targetDpr = [1, 2],
  isSleeping = false,
  isPaused = false,
  isGlitching = false,
  isArenaZoomed = false,
  isSkateparkActive = false,
  skateparkSeed = 1337,
  focusedMarbleIndex = null,
  isBulletTime = false,
  isMachinimaMode = false,
  onSelectPovMarble,
  onCyclePovMarble,
  onExitPov,
  onExitMachinima,
  onPinchOut,
  onPinchIn,
  onSkyHorizonChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const lastMarbleInteractEventRef = useRef<Event | null>(null)
  const lastCenterTapAtRef = useRef(-Infinity)
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)
  const isPovActive = isSkateparkActive && focusedMarbleIndex !== null

  const { orbitRef, wasOrbitDragRef } = useMarblePovOrbit({
    containerRef,
    isActive: isPovActive,
    isPaused,
    onExitPov,
  })

  useMarblesPinchGesture({
    containerRef,
    isPaused,
    isDisabled: isPovActive,
    onPinchOut: () => onPinchOut?.(),
    onPinchIn: () => onPinchIn?.(),
  })

  const handlePovMarbleInteract = useCallback((nativeEvent?: Event) => {
    if (nativeEvent) {
      lastMarbleInteractEventRef.current = nativeEvent
    }
  }, [])

  const handleContainerClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isPovActive || !isMachinimaMode || isPaused) return
      if (wasOrbitDragRef.current) return
      if (e.nativeEvent && lastMarbleInteractEventRef.current === e.nativeEvent) return
      const targetEl = e.target as HTMLElement | null
      if (targetEl?.getAttribute?.('data-testid')?.startsWith('marbles-marble-')) return

      const el = containerRef.current
      if (!el) return
      const now = performance.now()
      const rect = el.getBoundingClientRect()
      const width = rect.width || (typeof window !== 'undefined' ? window.innerWidth : 0) || 1
      const relX = (e.clientX - rect.left) / width

      if (relX < 0.33) {
        onCyclePovMarble?.(-1)
      } else if (relX > 0.67) {
        onCyclePovMarble?.(1)
      } else {
        if (now - lastCenterTapAtRef.current < 360) {
          lastCenterTapAtRef.current = -Infinity
          onExitMachinima?.()
        } else {
          lastCenterTapAtRef.current = now
        }
      }
    },
    [isPovActive, isMachinimaMode, isPaused, wasOrbitDragRef, onCyclePovMarble, onExitMachinima]
  )

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      data-testid="marbles-scene-container"
      className="relative w-full h-full overflow-hidden overscroll-none touch-none select-none bg-[#1c1b22]"
    >
      <Canvas
        camera={MARBLES_CAMERA_CONFIG}
        dpr={targetDpr}
        frameloop={frameloopMode}
        gl={MARBLES_GL_CONFIG}
      >
        <color attach="background" args={SCENE_BG_COLOR} />
        <FrameGovernor targetFps={targetFps} isSleeping={isSleeping} isPaused={isPaused} />
        <Suspense fallback={null}>
          <MarblesSceneContent
            theme={theme}
            marbleSpecs={marbleSpecs}
            dropTrigger={dropTrigger}
            marblesParams={marblesParams}
            isPaused={isPaused}
            isGlitching={isGlitching}
            isArenaZoomed={isArenaZoomed}
            isSkateparkActive={isSkateparkActive}
            skateparkSeed={skateparkSeed}
            focusedMarbleIndex={focusedMarbleIndex}
            isBulletTime={isBulletTime}
            orbitRef={orbitRef}
            wasOrbitDragRef={wasOrbitDragRef}
            onSelectPovMarble={onSelectPovMarble}
            onPovMarbleInteract={handlePovMarbleInteract}
            onTriggerMayhem={onPinchOut}
            onSkyHorizonChange={onSkyHorizonChange}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
