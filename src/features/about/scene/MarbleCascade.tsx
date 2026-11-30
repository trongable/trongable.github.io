import React, { useEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { ABOUT_MARBLE_SPECS, AboutMarbleSpec } from '@/features/about/data/aboutData'
import {
  AboutSceneParams,
  DEFAULT_ABOUT_PARAMS,
  MARBLE_WRAP_MODE_INDEX,
} from '@/features/about/data/aboutTunerConfig'
import {
  ABOUT_FLOOR_Y,
  createMarbleStates,
  kickMarblesForMayhem,
  knockMarble,
  MARBLE_LANE_HALF_WIDTH,
  MarbleBodyState,
  stepMarblePhysics,
} from '@/features/about/math/marblePhysics'
import type { AcceleratorPadSpec, RampSpec } from '@/features/about/math/marbleSkatepark'
import { useMarbleTiltSensor } from '@/features/about/hooks/useMarbleTiltSensor'
import { GLITCH_MEMORY_IMAGES } from '@/features/effects/GpuGlitchOverlay'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import {
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
} from '@/features/about/shaders/ornamentMarbleShader'

export interface MarbleCascadeProps {
  theme: ThemeColor
  specs?: AboutMarbleSpec[]
  dropTrigger?: number
  isPaused?: boolean
  isGlitching?: boolean
  glitchImageRate?: number
  floorY?: number
  laneHalfWidth?: number
  params?: AboutSceneParams
  floorCursorRef?: React.RefObject<{ x: number; z: number; active: boolean }>
  mayhemMode?: boolean
  ramps?: RampSpec[]
  acceleratorPads?: AcceleratorPadSpec[]
}

const CYAN_GLITCH = '#00f0ff'
const MAGENTA_GLITCH = '#ff0055'
const WHITE_GLITCH = '#ffffff'

/**
 * Picks 1 to 4 distinct marble indices to receive full-sphere glitch corruption
 * during a single burst.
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

interface MarbleMeshSlotProps {
  spec: AboutMarbleSpec
  sharedGeo: THREE.SphereGeometry
  theme: ThemeColor
  params: AboutSceneParams
  maxAnisotropy: number
  meshRef: (el: THREE.Mesh | null) => void
  matRef: (el: THREE.ShaderMaterial | null) => void
  onKnock: (e: ThreeEvent<PointerEvent>) => void
}

const MarbleMeshSlot: React.FC<MarbleMeshSlotProps> = ({
  spec,
  sharedGeo,
  theme,
  params,
  maxAnisotropy,
  meshRef,
  matRef,
  onKnock,
}) => {
  const localMatRef = useRef<THREE.ShaderMaterial | null>(null)
  const texRef = useRef<THREE.Texture | null>(null)

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uHasMap: { value: false },
      uImageAspect: { value: spec.imageAspect },
      uSwirlPhase: { value: spec.swirlPhase },
      uThemeColor: { value: new THREE.Color(theme.primary).convertLinearToSRGB() },
      uWrapMode: { value: MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode] },
      uWrapZoom: { value: params.marbleWrapZoom },
      uFisheye: { value: params.marbleFisheye },
      uSwirlIntensity: { value: params.marbleSwirlIntensity },
      uGloss: { value: params.marbleGloss },
      uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      uGlitchIntensity: { value: 0 },
      uGlitchTint: { value: new THREE.Color(WHITE_GLITCH) },
      uGlitchSecondaryTint: { value: new THREE.Color(CYAN_GLITCH) },
      uGlitchSeed: { value: 0 },
      uGlitchMap: { value: null as THREE.Texture | null },
      uHasGlitchMap: { value: false },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [spec.imageAspect, spec.swirlPhase]
  )

  useEffect(() => {
    let active = true

    if (typeof Image !== 'undefined') {
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin('anonymous')
      loader.load(
        spec.imageUrl,
        (loadedTex) => {
          if (!active) {
            loadedTex.dispose()
            return
          }
          loadedTex.colorSpace = THREE.NoColorSpace
          loadedTex.generateMipmaps = true
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter
          loadedTex.magFilter = THREE.LinearFilter
          loadedTex.anisotropy = maxAnisotropy

          texRef.current = loadedTex
          uniforms.uMap.value = loadedTex
          uniforms.uHasMap.value = true
          if (localMatRef.current?.uniforms) {
            localMatRef.current.uniforms.uMap.value = loadedTex
            localMatRef.current.uniforms.uHasMap.value = true
          }
        },
        undefined,
        () => {}
      )
    }

    return () => {
      active = false
      texRef.current?.dispose()
      texRef.current = null
      localMatRef.current?.dispose()
    }
  }, [spec.imageUrl, maxAnisotropy, uniforms])

  useEffect(() => {
    const wrapIdx = MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode]
    uniforms.uThemeColor.value.set(theme.primary).convertLinearToSRGB()
    uniforms.uWrapMode.value = wrapIdx
    uniforms.uWrapZoom.value = params.marbleWrapZoom
    uniforms.uFisheye.value = params.marbleFisheye
    uniforms.uSwirlIntensity.value = params.marbleSwirlIntensity
    uniforms.uGloss.value = params.marbleGloss

    if (localMatRef.current?.uniforms) {
      localMatRef.current.uniforms.uThemeColor.value.set(theme.primary).convertLinearToSRGB()
      localMatRef.current.uniforms.uWrapMode.value = wrapIdx
      localMatRef.current.uniforms.uWrapZoom.value = params.marbleWrapZoom
      localMatRef.current.uniforms.uFisheye.value = params.marbleFisheye
      localMatRef.current.uniforms.uSwirlIntensity.value = params.marbleSwirlIntensity
      localMatRef.current.uniforms.uGloss.value = params.marbleGloss
    }
  }, [theme.primary, params, uniforms])

  return (
    <mesh
      ref={meshRef}
      geometry={sharedGeo}
      position={[spec.spawnX, spec.spawnY, spec.spawnZ]}
      scale={[spec.radius, spec.radius, spec.radius]}
      renderOrder={2}
      onPointerDown={onKnock}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        if (typeof document !== 'undefined') document.body.style.cursor = 'default'
      }}
    >
      <shaderMaterial
        ref={(el) => {
          localMatRef.current = el
          matRef(el)
        }}
        vertexShader={ORNAMENT_MARBLE_VERTEX_SHADER}
        fragmentShader={ORNAMENT_MARBLE_FRAGMENT_SHADER}
        uniforms={uniforms}
        toneMapped={false}
      />
    </mesh>
  )
}

export const MarbleCascade: React.FC<MarbleCascadeProps> = ({
  theme,
  specs = ABOUT_MARBLE_SPECS,
  dropTrigger = 0,
  isPaused = false,
  isGlitching = false,
  glitchImageRate = 1.0,
  floorY = ABOUT_FLOOR_Y,
  laneHalfWidth = MARBLE_LANE_HALF_WIDTH,
  params = DEFAULT_ABOUT_PARAMS,
  floorCursorRef,
  mayhemMode = false,
  ramps,
  acceleratorPads,
}) => {
  const { gl } = useThree()
  const maxAnisotropy = Math.min(4, gl?.capabilities?.getMaxAnisotropy?.() ?? 2)

  const sharedSphereGeo = useMemo(() => new THREE.SphereGeometry(1, 48, 36), [])
  const meshRefs = useRef<(THREE.Mesh | null)[]>([])
  const matRefs = useRef<(THREE.ShaderMaterial | null)[]>([])
  const bodiesRef = useRef<MarbleBodyState[]>(createMarbleStates(specs, laneHalfWidth))
  const lastDropTriggerRef = useRef<number>(dropTrigger)
  const prevMayhemRef = useRef<boolean>(mayhemMode)
  const glitchTexturesRef = useRef<THREE.Texture[]>([])
  const activeGlitchMaskRef = useRef<boolean[]>([])
  const activeGlitchHasImageRef = useRef<boolean[]>([])
  const activeGlitchImageIdxRef = useRef<number[]>([])
  const prevGlitchingRef = useRef<boolean>(false)
  const glitchFrameElapsedRef = useRef<number>(0)
  const tiltRef = useMarbleTiltSensor(!isPaused)

  useEffect(() => {
    if (typeof Image === 'undefined') return
    let active = true
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')

    GLITCH_MEMORY_IMAGES.forEach((src) => {
      loader.load(
        src,
        (tex) => {
          if (!active) {
            tex.dispose()
            return
          }
          tex.colorSpace = THREE.NoColorSpace
          tex.wrapS = THREE.RepeatWrapping
          tex.wrapT = THREE.RepeatWrapping
          glitchTexturesRef.current.push(tex)
        },
        undefined,
        () => {}
      )
    })

    return () => {
      active = false
      glitchTexturesRef.current.forEach((tex) => tex.dispose())
      glitchTexturesRef.current = []
    }
  }, [])

  useEffect(() => {
    if (lastDropTriggerRef.current !== dropTrigger || bodiesRef.current.length !== specs.length) {
      lastDropTriggerRef.current = dropTrigger
      bodiesRef.current = createMarbleStates(specs, laneHalfWidth)
      if (mayhemMode) {
        kickMarblesForMayhem(bodiesRef.current)
      }
    }
  }, [specs, dropTrigger, laneHalfWidth, mayhemMode])

  useEffect(() => {
    if (mayhemMode && !prevMayhemRef.current) {
      kickMarblesForMayhem(bodiesRef.current)
    }
    prevMayhemRef.current = mayhemMode
  }, [mayhemMode])

  useEffect(() => {
    const activeBurst = isGlitching && !isPaused && !isReducedMotionEnabled()
    if (activeBurst && !prevGlitchingRef.current) {
      const chosen = pickGlitchingMarbleIndices(specs.length)
      activeGlitchMaskRef.current.length = specs.length
      activeGlitchHasImageRef.current.length = specs.length
      activeGlitchImageIdxRef.current.length = specs.length
      for (let i = 0; i < specs.length; i++) {
        activeGlitchMaskRef.current[i] = false
        activeGlitchHasImageRef.current[i] = false
        activeGlitchImageIdxRef.current[i] = 0
      }
      const texCount = glitchTexturesRef.current.length
      chosen.forEach((idx) => {
        activeGlitchMaskRef.current[idx] = true
        if (texCount > 0 && Math.random() < glitchImageRate) {
          activeGlitchHasImageRef.current[idx] = true
          activeGlitchImageIdxRef.current[idx] = Math.floor(Math.random() * texCount)
        }
      })
      glitchFrameElapsedRef.current = 1.0
    } else if (!activeBurst) {
      for (let i = 0; i < activeGlitchMaskRef.current.length; i++) {
        activeGlitchMaskRef.current[i] = false
      }
    }
    prevGlitchingRef.current = activeBurst
  }, [isGlitching, isPaused, specs.length, glitchImageRate])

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
        mayhemMode,
        ramps,
        acceleratorPads,
      })
    }

    const glitchBurstActive = isGlitching && !isPaused && !isReducedMotionEnabled()
    const chromaticStrength = Math.max(0.025, params.marbleChromaticAberration)
    glitchFrameElapsedRef.current += delta
    const shouldStepGlitchFrame = glitchBurstActive && glitchFrameElapsedRef.current >= 0.065
    if (shouldStepGlitchFrame) {
      glitchFrameElapsedRef.current = 0
    }

    for (let i = 0; i < bodies.length; i++) {
      const mesh = meshRefs.current[i]
      const mat = matRefs.current[i]
      const b = bodies[i]

      if (mesh) {
        mesh.position.set(b.x, b.y, b.z)
        mesh.rotation.set(b.rotX, b.rotY, b.rotZ)
        mesh.scale.setScalar(b.radius)
      }

      if (mat?.uniforms) {
        const isMarbleGlitching = glitchBurstActive && Boolean(activeGlitchMaskRef.current[i])
        if (isMarbleGlitching) {
          if (shouldStepGlitchFrame || mat.uniforms.uGlitchIntensity.value === 0) {
            mat.uniforms.uGlitchIntensity.value = 1.0
            mat.uniforms.uGlitchSeed.value = Math.random() * 100.0
            mat.uniforms.uGlitchOffset.value.set(
              THREE.MathUtils.randFloatSpread(chromaticStrength * 2.2),
              THREE.MathUtils.randFloatSpread(chromaticStrength * 0.9)
            )
            const roll = Math.random()
            mat.uniforms.uGlitchTint.value.set(
              roll < 0.34 ? CYAN_GLITCH : roll < 0.68 ? MAGENTA_GLITCH : theme.primary
            )
            mat.uniforms.uGlitchSecondaryTint.value.set(
              roll < 0.5 ? MAGENTA_GLITCH : CYAN_GLITCH
            )
            const hasImg = activeGlitchHasImageRef.current[i]
            const imgIdx = activeGlitchImageIdxRef.current[i]
            const memTex = hasImg ? glitchTexturesRef.current[imgIdx] ?? null : null
            mat.uniforms.uGlitchMap.value = memTex
            mat.uniforms.uHasGlitchMap.value = memTex !== null
          }
        } else if (mat.uniforms.uGlitchIntensity.value !== 0) {
          mat.uniforms.uGlitchIntensity.value = 0
          mat.uniforms.uGlitchOffset.value.set(0, 0)
          mat.uniforms.uGlitchTint.value.set(WHITE_GLITCH)
          mat.uniforms.uHasGlitchMap.value = false
        }
      }
    }
  })

  return (
    <group data-testid="about-marble-cascade">
      {specs.map((spec, idx) => (
        <MarbleMeshSlot
          key={`${spec.id}-${dropTrigger}`}
          spec={spec}
          sharedGeo={sharedSphereGeo}
          theme={theme}
          params={params}
          maxAnisotropy={maxAnisotropy}
          meshRef={(el) => {
            meshRefs.current[idx] = el
          }}
          matRef={(el) => {
            matRefs.current[idx] = el
          }}
          onKnock={(e) => {
            if (isPaused) return
            e.stopPropagation()
            knockMarble(bodiesRef.current, idx, e.point)
          }}
        />
      ))}
    </group>
  )
}
