import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { MARBLE_SPECS, MarbleSpec, pickDistinctMarbleIndex } from '@/features/marbles/data/marblesData'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import {
  ABOUT_FLOOR_Y,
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
import { useButtonSounds } from 'button-sounds/react'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import '@/utils/buttonSounds'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'
import { MarbleMeshSlot } from '@/features/marbles/scene/MarbleMeshSlot'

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
  floorY = ABOUT_FLOOR_Y,
  laneHalfWidth = MARBLE_LANE_HALF_WIDTH,
  params = DEFAULT_MARBLES_PARAMS,
  floorCursorRef,
  mayhemMode = false,
  ramps,
  acceleratorPads,
  onTriggerMayhem,
}) => {
  const { gl } = useThree()
  const maxAnisotropy = getClampedMaxAnisotropy(gl)

  const sharedSphereGeo = useMemo(() => new THREE.SphereGeometry(1, 36, 26), [])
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
  const marbleSoundTriggerRef = useRef<HTMLButtonElement | null>(null)
  if (!marbleSoundTriggerRef.current && typeof document !== 'undefined') {
    marbleSoundTriggerRef.current = document.createElement('button')
  }
  useButtonSounds(marbleSoundTriggerRef, 'tonal-on', { volume: 0.45, pitchVariation: 0.1 })

  const interactionStateRef = useRef({ isPaused, mayhemMode, onTriggerMayhem })
  interactionStateRef.current = { isPaused, mayhemMode, onTriggerMayhem }

  const handleSlotMeshMount = useCallback((idx: number, el: THREE.Mesh | null) => {
    meshRefs.current[idx] = el
  }, [])
  const handleSlotMatMount = useCallback((idx: number, el: THREE.ShaderMaterial | null) => {
    matRefs.current[idx] = el
  }, [])
  const handleSlotTexMount = useCallback((idx: number, tex: THREE.Texture | null) => {
    slotTexturesRef.current[idx] = tex
  }, [])
  const handleSlotKnock = useCallback((idx: number, e: ThreeEvent<PointerEvent>) => {
    const state = interactionStateRef.current
    if (state.isPaused) return
    e.stopPropagation()
    marbleSoundTriggerRef.current?.dispatchEvent(new Event('pointerdown'))
    knockMarble(bodiesRef.current, idx, e.point)
    if (!state.mayhemMode) {
      marbleClickCountRef.current += 1
      if (marbleClickCountRef.current >= 3) {
        marbleClickCountRef.current = 0
        state.onTriggerMayhem?.()
      }
    }
  }, [])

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
      sharedSphereGeo.dispose()
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'default'
      }
    }
  }, [sharedSphereGeo])

  useFrame((_, delta) => {
    const bodies = bodiesRef.current

    if (!isPaused) {
      const tilt = tiltRef.current
      const shakeImpulseY = tilt.shakeImpulseY
      tilt.shakeImpulseY = 0

      stepMarblePhysics(bodies, delta, {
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
          key={`${spec.id}-${dropTrigger}`}
          slotIndex={idx}
          spec={spec}
          sharedGeo={sharedSphereGeo}
          theme={theme}
          params={params}
          maxAnisotropy={maxAnisotropy}
          onMeshMount={handleSlotMeshMount}
          onMatMount={handleSlotMatMount}
          onTexMount={handleSlotTexMount}
          onKnockSlot={handleSlotKnock}
        />
      ))}
    </group>
  )
})
