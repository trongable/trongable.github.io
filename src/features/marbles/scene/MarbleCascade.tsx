import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { MARBLE_SPECS, MarbleSpec, pickDistinctMarbleIndex } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import {
  MARBLE_FLOOR_Y,
  createMarbleStates,
  kickMarblesForMayhem,
  knockMarble,
  MARBLE_LANE_HALF_WIDTH,
  MarbleBodyState,
  stepMarblePhysics,
} from '@/features/marbles/math/marblePhysics'
import type { AcceleratorPadSpec, RampSpec } from '@/features/marbles/math/marbleSkatepark'
import type { FloorCursorState } from '@/features/marbles/scene/MeshFloor'
import { useMarbleTiltSensor } from '@/features/marbles/hooks/useMarbleTiltSensor'
import { POV_BULLET_TIME_SCALE } from '@/features/marbles/hooks/useMarblePovOrbit'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import { useWrappedButtonSounds } from '@/utils/buttonSounds'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'
import { MarbleMeshSlot } from '@/features/marbles/scene/MarbleMeshSlot'
import {
  MARBLE_GPU_UPLOAD_BUDGET_MS,
  MarbleTextureUploadQueue,
} from '@/features/marbles/shaders/marbleTextureLoader'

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

/**
 * Picks 1 to 4 distinct marble indices to receive RGB chromatic aberration
 * during a single glitch burst.
 */
export function pickGlitchingMarbleIndices(
  totalCount: number,
  rng: () => number = Math.random
): number[] {
  if (totalCount <= 0) return []
  const maxPick = Math.min(4, totalCount)
  const count = 1 + Math.floor(rng() * maxPick)
  const pool: number[] = []
  for (let i = 0; i < totalCount; i++) {
    pool.push(i)
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = pool[i]
    pool[i] = pool[j]
    pool[j] = tmp
  }
  return pool.slice(0, count)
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
  const marbleClickCountRef = useRef<number>(0)
  const activeGlitchMaskRef = useRef<boolean[]>([])
  const glitchSwapIndicesRef = useRef<number[]>([])
  const jitterEulerRef = useRef(new THREE.Euler())
  const jitterQuatRef = useRef(new THREE.Quaternion())
  const prevGlitchingRef = useRef<boolean>(false)
  const glitchFrameElapsedRef = useRef<number>(0)
  const tiltRef = useMarbleTiltSensor(!isPaused)
  const timeScaleRef = useRef(1.0)
  const pendingTapRef = useRef<{ idx: number; x: number; y: number } | null>(null)
  const lastPointerTapRef = useRef<{ idx: number; at: number }>({ idx: -1, at: -Infinity })
  const { play: playMarbleSound } = useWrappedButtonSounds('tonal-on')

  const interactionStateRef = useRef({
    isPaused,
    mayhemMode,
    focusedMarbleIndex,
    onSelectPovMarble,
    onPovMarbleInteract,
    onTriggerMayhem,
  })
  interactionStateRef.current = {
    isPaused,
    mayhemMode,
    focusedMarbleIndex,
    onSelectPovMarble,
    onPovMarbleInteract,
    onTriggerMayhem,
  }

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
  const commitPovSelection = useCallback(
    (idx: number, nativeEvent?: Event) => {
      interactionStateRef.current.onPovMarbleInteract?.(nativeEvent)
      playMarbleSound()
      const b = bodiesRef.current[idx]
      if (b && povTelemetryRef?.current) {
        povTelemetryRef.current.index = idx
        povTelemetryRef.current.x = b.x
        povTelemetryRef.current.y = b.y
        povTelemetryRef.current.z = b.z
        povTelemetryRef.current.vx = b.vx
        povTelemetryRef.current.vy = b.vy
        povTelemetryRef.current.vz = b.vz
        povTelemetryRef.current.radius = b.radius
      }
      interactionStateRef.current.onSelectPovMarble?.(idx)
    },
    [playMarbleSound, povTelemetryRef]
  )

  const handleSlotKnock = useCallback(
    (idx: number, e: ThreeEvent<PointerEvent>) => {
      const state = interactionStateRef.current
      if (state.isPaused) return
      e.stopPropagation()
      if (state.mayhemMode) {
        state.onPovMarbleInteract?.(e.nativeEvent)
        pendingTapRef.current = {
          idx,
          x: e.nativeEvent?.clientX ?? 0,
          y: e.nativeEvent?.clientY ?? 0,
        }
        return
      }
      playMarbleSound()
      knockMarble(bodiesRef.current, idx, e.point)
      marbleClickCountRef.current += 1
      if (marbleClickCountRef.current >= 3) {
        marbleClickCountRef.current = 0
        state.onTriggerMayhem?.()
      }
    },
    [playMarbleSound]
  )

  const handleSlotSelect = useCallback(
    (idx: number, e: ThreeEvent<MouseEvent>) => {
      const state = interactionStateRef.current
      if (state.isPaused || !state.mayhemMode) return
      if (wasOrbitDragRef?.current) return
      e.stopPropagation()
      // Avoid double-triggering if pointerup already committed this exact marble tap
      if (
        lastPointerTapRef.current.idx === idx &&
        performance.now() - lastPointerTapRef.current.at < 80
      ) {
        interactionStateRef.current.onPovMarbleInteract?.(e.nativeEvent)
        lastPointerTapRef.current.at = -Infinity
        return
      }
      commitPovSelection(idx, e.nativeEvent)
    },
    [commitPovSelection, wasOrbitDragRef]
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleWindowPointerUp = (e: PointerEvent) => {
      const pending = pendingTapRef.current
      pendingTapRef.current = null
      if (!pending) return
      const state = interactionStateRef.current
      if (state.isPaused || !state.mayhemMode || wasOrbitDragRef?.current) return
      const dist = Math.hypot((e.clientX ?? 0) - pending.x, (e.clientY ?? 0) - pending.y)
      if (dist >= 6) return
      lastPointerTapRef.current = { idx: pending.idx, at: performance.now() }
      commitPovSelection(pending.idx, e)
    }
    const handleWindowPointerCancel = () => {
      pendingTapRef.current = null
    }
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', handleWindowPointerCancel)
    return () => {
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', handleWindowPointerCancel)
    }
  }, [commitPovSelection, wasOrbitDragRef])

  useEffect(() => {
    if (lastDropTriggerRef.current !== dropTrigger || bodiesRef.current.length !== specs.length) {
      lastDropTriggerRef.current = dropTrigger
      marbleClickCountRef.current = 0
      bodiesRef.current = createMarbleStates(specs, laneHalfWidth)
      if (mayhemMode) {
        kickMarblesForMayhem(bodiesRef.current)
      }
    }
  }, [specs, dropTrigger, laneHalfWidth, mayhemMode])

  useEffect(() => {
    if (mayhemMode && !prevMayhemRef.current) {
      kickMarblesForMayhem(bodiesRef.current)
    } else if (!mayhemMode && prevMayhemRef.current) {
      marbleClickCountRef.current = 0
    }
    prevMayhemRef.current = mayhemMode
  }, [mayhemMode])

  useEffect(() => {
    const activeBurst = isGlitching && !isPaused && !isReducedMotionEnabled()
    if (activeBurst && !prevGlitchingRef.current) {
      const chosen = pickGlitchingMarbleIndices(specs.length)
      activeGlitchMaskRef.current.length = specs.length
      glitchSwapIndicesRef.current.length = specs.length
      for (let i = 0; i < specs.length; i++) {
        activeGlitchMaskRef.current[i] = false
        glitchSwapIndicesRef.current[i] = i
      }
      chosen.forEach((idx) => {
        activeGlitchMaskRef.current[idx] = true
        glitchSwapIndicesRef.current[idx] = pickDistinctMarbleIndex(idx, specs.length)
      })
      glitchFrameElapsedRef.current = 1.0
    } else if (!activeBurst && prevGlitchingRef.current) {
      for (let i = 0; i < activeGlitchMaskRef.current.length; i++) {
        activeGlitchMaskRef.current[i] = false
        glitchSwapIndicesRef.current[i] = i
        const mat = matRefs.current[i]
        const spec = specs[i]
        if (mat?.uniforms && spec) {
          const ownTex = slotTexturesRef.current[i] ?? null
          mat.uniforms.uMap.value = ownTex
          mat.uniforms.uHasMap.value = Boolean(ownTex)
          mat.uniforms.uImageAspect.value = spec.imageAspect
          mat.uniforms.uSwirlPhase.value = spec.swirlPhase
          mat.uniforms.uGlitchIntensity.value = 0
          mat.uniforms.uGlitchOffset.value.set(0, 0)
        }
      }
    }
    prevGlitchingRef.current = activeBurst
  }, [isGlitching, isPaused, specs])

  useEffect(() => {
    return () => {
      uploadQueue.clear()
      sharedSphereGeo.dispose()
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'default'
      }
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

      stepMarblePhysics(bodies, simDelta, {
        floorY,
        laneHalfWidth,
        gravity: params.marbleGravity,
        restitutionScale: params.marbleRestitution,
        pileStopZ: params.marblePileStopZ,
        tiltAccelX: tilt.accelX,
        tiltAccelZ: tilt.accelZ,
        shakeImpulseY,
        cursorWorldX: floorCursorRef?.current?.x ?? 0,
        cursorWorldZ: floorCursorRef?.current?.z ?? 0,
        cursorActive: (floorCursorRef?.current?.active ?? false) && params.floorLensMode !== 'off',
        gravityWellStrength: params.floorGravityWellStrength,
        gravityWellRadius: params.floorLensRadius,
        gravityWellSign: params.floorLensMode === 'concave' ? 1 : -1,
        floorLensMode: params.floorLensMode,
        floorLensStrength: params.floorLensStrength,
        floorLensIntensity: floorCursorRef?.current?.intensity,
        mayhemMode,
        ramps,
        acceleratorPads,
      })
    }

    if (povTelemetryRef?.current) {
      if (focusedMarbleIndex !== null && bodies[focusedMarbleIndex]) {
        const fb = bodies[focusedMarbleIndex]
        povTelemetryRef.current.index = focusedMarbleIndex
        povTelemetryRef.current.x = fb.x
        povTelemetryRef.current.y = fb.y
        povTelemetryRef.current.z = fb.z
        povTelemetryRef.current.vx = fb.vx
        povTelemetryRef.current.vy = fb.vy
        povTelemetryRef.current.vz = fb.vz
        povTelemetryRef.current.radius = fb.radius
      } else {
        povTelemetryRef.current.index = null
      }
    }

    const glitchBurstActive = isGlitching && !isPaused && !isReducedMotionEnabled()
    const chromaticStrength = Math.max(0.025, params.marbleChromaticAberration)
    glitchFrameElapsedRef.current += delta
    const shouldStepGlitchFrame = glitchBurstActive && glitchFrameElapsedRef.current >= 0.045
    if (shouldStepGlitchFrame) {
      glitchFrameElapsedRef.current = 0
    }

    for (let i = 0; i < bodies.length; i++) {
      const mesh = meshRefs.current[i]
      const mat = matRefs.current[i]
      const b = bodies[i]
      const spec = specs[i]
      const isMarbleGlitching = glitchBurstActive && Boolean(activeGlitchMaskRef.current[i])

      if (mesh) {
        if (isMarbleGlitching) {
          mesh.position.set(
            b.x + THREE.MathUtils.randFloatSpread(0.14),
            b.y + THREE.MathUtils.randFloatSpread(0.06),
            b.z
          )
          const spinJitter = THREE.MathUtils.randFloatSpread(0.14)
          if (mesh.quaternion) {
            jitterEulerRef.current.set(spinJitter * 0.5, spinJitter, 0)
            jitterQuatRef.current.setFromEuler(jitterEulerRef.current)
            mesh.quaternion.set(b.qx, b.qy, b.qz, b.qw)
            mesh.quaternion.multiply(jitterQuatRef.current)
          } else {
            mesh.rotation.set(b.rotX + spinJitter * 0.5, b.rotY + spinJitter, b.rotZ)
          }
          mesh.scale.setScalar(b.radius * 1.12)
        } else {
          mesh.position.set(b.x, b.y, b.z)
          if (mesh.quaternion) {
            mesh.quaternion.set(b.qx, b.qy, b.qz, b.qw)
          } else {
            mesh.rotation.set(b.rotX, b.rotY, b.rotZ)
          }
          mesh.scale.setScalar(b.radius)
        }
      }

      if (mat?.uniforms) {
        if (isMarbleGlitching) {
          if (shouldStepGlitchFrame || mat.uniforms.uGlitchIntensity.value === 0) {
            if (specs.length > 1) {
              const prevSwapIdx = glitchSwapIndicesRef.current[i] ?? i
              let nextSwapIdx = (prevSwapIdx + 1) % specs.length
              if (nextSwapIdx === i) {
                nextSwapIdx = (nextSwapIdx + 1) % specs.length
              }
              glitchSwapIndicesRef.current[i] = nextSwapIdx
              const swapSpec = specs[nextSwapIdx]
              const swapTex = slotTexturesRef.current[nextSwapIdx]
              if (swapTex && swapSpec) {
                mat.uniforms.uMap.value = swapTex
                mat.uniforms.uHasMap.value = true
                mat.uniforms.uImageAspect.value = swapSpec.imageAspect
                mat.uniforms.uSwirlPhase.value = swapSpec.swirlPhase
              }
            }

            mat.uniforms.uGlitchIntensity.value = 1.0
            mat.uniforms.uGlitchOffset.value.set(
              THREE.MathUtils.randFloatSpread(chromaticStrength * 2.2),
              THREE.MathUtils.randFloatSpread(chromaticStrength * 0.9)
            )
          }
        } else if (mat.uniforms.uGlitchIntensity.value !== 0) {
          // Always restore each marble back onto its own original texture/spec when glitch ends
          if (spec) {
            const ownTex = slotTexturesRef.current[i] ?? null
            mat.uniforms.uMap.value = ownTex
            mat.uniforms.uHasMap.value = Boolean(ownTex)
            mat.uniforms.uImageAspect.value = spec.imageAspect
            mat.uniforms.uSwirlPhase.value = spec.swirlPhase
          }
          mat.uniforms.uGlitchIntensity.value = 0
          mat.uniforms.uGlitchOffset.value.set(0, 0)
        }
      }
    }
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
