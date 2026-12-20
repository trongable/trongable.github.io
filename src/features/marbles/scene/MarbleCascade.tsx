import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import {
  MARBLE_SPECS,
  MarbleSpec,
} from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import {
  MARBLE_FLOOR_Y,
  createMarbleStates,
  kickMarblesForMayhem,
  MARBLE_LANE_HALF_WIDTH,
  stepMarblePhysics,
} from '@/features/marbles/math/marblePhysics'
import type {
  MarbleBodyState,
  MarblePhysicsOptions,
} from '@/features/marbles/math/marblePhysicsTypes'
import type { AcceleratorPadSpec, RampSpec } from '@/features/marbles/math/marbleSkateparkTypes'
import type { FloorCursorState } from '@/features/marbles/scene/MeshFloor'
import { useMarbleTiltSensor } from '@/features/marbles/hooks/useMarbleTiltSensor'
import { useMarbleSlotInteraction } from '@/features/marbles/hooks/useMarbleSlotInteraction'
import { useMarbleCascadeGlitch } from '@/features/marbles/hooks/useMarbleCascadeGlitch'
import { writePovTelemetry } from '@/features/marbles/math/marbleGlitchMath'
import { POV_BULLET_TIME_SCALE } from '@/features/marbles/math/marblePovMath'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'
import { setDocumentCursor } from '@/utils/domInteraction'
import { MarbleMeshSlot } from '@/features/marbles/scene/MarbleMeshSlot'
import {
  MARBLE_GPU_UPLOAD_BUDGET_MS,
  MarbleTextureUploadQueue,
} from '@/features/marbles/loaders/marbleUploadQueue'
import { MARBLE_DEFAULT_CHROMATIC_STRENGTH } from '@/features/marbles/shaders/ornamentMarbleShader'

export interface MarblePovTelemetry {
  index: number | null
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  radius: number
}

export interface MarbleCascadeProps {
  theme: ThemeColor
  specs?: MarbleSpec[]
  dropTrigger?: number
  isPaused?: boolean
  isGlitching?: boolean
  floorY?: number
  laneHalfWidth?: number
  params?: MarblesSceneParams
  floorCursorRef?: React.RefObject<FloorCursorState>
  mayhemMode?: boolean
  ramps?: RampSpec[]
  acceleratorPads?: AcceleratorPadSpec[]
  focusedMarbleIndex?: number | null
  isBulletTime?: boolean
  povTelemetryRef?: React.RefObject<MarblePovTelemetry>
  wasOrbitDragRef?: React.RefObject<boolean>
  onSelectPovMarble?: (idx: number) => void
  onPovMarbleInteract?: (nativeEvent?: Event) => void
  onTriggerMayhem?: () => void
}

export const MarbleCascade: React.FC<MarbleCascadeProps> = React.memo(({
  theme,
  specs = MARBLE_SPECS,
  dropTrigger = 0,
  isPaused = false,
  isGlitching = false,
  floorY = MARBLE_FLOOR_Y,
  laneHalfWidth = MARBLE_LANE_HALF_WIDTH,
  params = DEFAULT_MARBLES_PARAMS,
  floorCursorRef,
  mayhemMode = false,
  ramps,
  acceleratorPads,
  focusedMarbleIndex = null,
  isBulletTime = false,
  povTelemetryRef,
  wasOrbitDragRef,
  onSelectPovMarble,
  onPovMarbleInteract,
  onTriggerMayhem,
}) => {
  const { gl, invalidate } = useThree()
  const maxAnisotropy = getClampedMaxAnisotropy(gl)

  const sharedSphereGeo = useMemo(() => new THREE.SphereGeometry(1, 36, 26), [])
  const uploadQueue = useMemo(() => new MarbleTextureUploadQueue(), [])
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([])
  const slotTexturesRef = useRef<(THREE.Texture | null)[]>([])
  const bodiesRef = useRef<MarbleBodyState[]>(createMarbleStates(specs, laneHalfWidth))
  const lastDropTriggerRef = useRef<number>(dropTrigger)
  const prevMayhemRef = useRef<boolean>(mayhemMode)
  const tiltRef = useMarbleTiltSensor(!isPaused && !mayhemMode)
  const timeScaleRef = useRef(1.0)
  const physicsOptionsRef = useRef<MarblePhysicsOptions>({})
  const { play: playMarbleSound } = useWrappedButtonSounds('tonal-on')

  const { handleSlotKnock, handleSlotSelect, resetClickCount } = useMarbleSlotInteraction({
    bodiesRef,
    povTelemetryRef,
    wasOrbitDragRef,
    isPaused,
    mayhemMode,
    focusedMarbleIndex,
    onSelectPovMarble,
    onPovMarbleInteract,
    onTriggerMayhem,
    playMarbleSound,
  })

  const { syncFramePosesAndGlitch } = useMarbleCascadeGlitch({
    isGlitching,
    isPaused,
    specs,
    matRefs,
    slotTexturesRef,
  })

  const handleSlotMeshMount = useCallback((idx: number, el: THREE.Mesh | null) => {
    meshRefs.current[idx] = el
  }, [])
  const handleSlotMatMount = useCallback((idx: number, el: THREE.ShaderMaterial | null) => {
    matRefs.current[idx] = el
  }, [])
  const handleSlotTexMount = useCallback((idx: number, tex: THREE.Texture | null) => {
    slotTexturesRef.current[idx] = tex
  }, [])
  const handleTextureQueued = useCallback(() => {
    invalidate?.()
  }, [invalidate])

  useEffect(() => {
    if (lastDropTriggerRef.current !== dropTrigger || bodiesRef.current.length !== specs.length) {
      lastDropTriggerRef.current = dropTrigger
      resetClickCount()
      bodiesRef.current = createMarbleStates(specs, laneHalfWidth)
      if (mayhemMode) {
        kickMarblesForMayhem(bodiesRef.current)
      }
    }
  }, [specs, dropTrigger, laneHalfWidth, mayhemMode, resetClickCount])

  useEffect(() => {
    if (mayhemMode && !prevMayhemRef.current) {
      kickMarblesForMayhem(bodiesRef.current)
    } else if (!mayhemMode && prevMayhemRef.current) {
      resetClickCount()
    }
    prevMayhemRef.current = mayhemMode
  }, [mayhemMode, resetClickCount])

  useEffect(() => {
    return () => {
      uploadQueue.clear()
      sharedSphereGeo.dispose()
      setDocumentCursor('default')
    }
  }, [sharedSphereGeo, uploadQueue])

  useFrame((_, delta) => {
    if (uploadQueue.size > 0) {
      uploadQueue.drain(gl, MARBLE_GPU_UPLOAD_BUDGET_MS)
      if (uploadQueue.size > 0) {
        invalidate?.()
      }
    }
    const bodies = bodiesRef.current
    const rawDt = Math.min(Math.max(delta, 0), 0.05)

    if (!isPaused) {
      const targetTimeScale = mayhemMode && isBulletTime ? POV_BULLET_TIME_SCALE : 1.0
      timeScaleRef.current = THREE.MathUtils.damp(timeScaleRef.current, targetTimeScale, 8, rawDt)
      const simDelta = rawDt * timeScaleRef.current

      const tilt = tiltRef.current
      const shakeImpulseY = tilt.shakeImpulseY
      tilt.shakeImpulseY = 0

      const opts = physicsOptionsRef.current
      opts.floorY = floorY
      opts.laneHalfWidth = laneHalfWidth
      opts.gravity = params.marbleGravity
      opts.restitutionScale = params.marbleRestitution
      opts.pileStopZ = params.marblePileStopZ
      opts.tiltAccelX = tilt.accelX
      opts.tiltAccelZ = tilt.accelZ
      opts.shakeImpulseY = shakeImpulseY
      opts.cursorWorldX = floorCursorRef?.current?.x ?? 0
      opts.cursorWorldZ = floorCursorRef?.current?.z ?? 0
      opts.cursorActive = (floorCursorRef?.current?.active ?? false) && params.floorLensMode !== 'off'
      opts.gravityWellStrength = params.floorGravityWellStrength
      opts.gravityWellRadius = params.floorLensRadius
      opts.gravityWellSign = params.floorLensMode === 'concave' ? 1 : -1
      opts.floorLensMode = params.floorLensMode
      opts.floorLensStrength = params.floorLensStrength
      opts.floorLensIntensity = floorCursorRef?.current?.intensity
      opts.mayhemMode = mayhemMode
      opts.ramps = ramps
      opts.acceleratorPads = acceleratorPads
      stepMarblePhysics(bodies, simDelta, opts)
    }

    if (povTelemetryRef?.current) {
      if (focusedMarbleIndex !== null && bodies[focusedMarbleIndex]) {
        writePovTelemetry(povTelemetryRef.current, focusedMarbleIndex, bodies[focusedMarbleIndex])
      } else {
        povTelemetryRef.current.index = null
      }
    }

    const glitchBurstActive = isGlitching && !isPaused && !isReducedMotionEnabled()
    const chromaticStrength = Math.max(
      MARBLE_DEFAULT_CHROMATIC_STRENGTH,
      params.marbleChromaticAberration
    )
    syncFramePosesAndGlitch(
      bodies,
      meshRefs.current,
      matRefs.current,
      slotTexturesRef.current,
      delta,
      chromaticStrength,
      glitchBurstActive
    )
  })

  return (
    <group data-testid="marbles-marble-cascade">
      {specs.map((spec, idx) => (
        <MarbleMeshSlot
          key={spec.id}
          slotIndex={idx}
          spec={spec}
          sharedGeo={sharedSphereGeo}
          theme={theme}
          params={params}
          maxAnisotropy={maxAnisotropy}
          uploadQueue={uploadQueue}
          onTextureQueued={handleTextureQueued}
          onMeshMount={handleSlotMeshMount}
          onMatMount={handleSlotMatMount}
          onTexMount={handleSlotTexMount}
          onKnockSlot={handleSlotKnock}
          onSelectSlot={handleSlotSelect}
        />
      ))}
    </group>
  )
})
