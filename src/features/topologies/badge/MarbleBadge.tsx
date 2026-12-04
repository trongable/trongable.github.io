import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { DistanceMetric } from '@/context/DebugDistanceContext'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import {
  DEFAULT_MARBLES_PARAMS,
  MARBLE_WRAP_MODE_INDEX,
} from '@/features/marbles/data/marblesTunerConfig'
import {
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
} from '@/features/marbles/shaders/ornamentMarbleShader'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import {
  TelemetryScratch,
  computeBadgeCameraDistance,
} from '@/features/topologies/badge/badgeTelemetry'

export interface MarbleBadgeProps {
  path: string
  position?: [number, number, number] | THREE.Vector3
  scale?: number
  opacity?: number | React.MutableRefObject<number>
  normalizedDepth?: number
  isHovered: boolean
  isExpanded: boolean
  isGlitching?: boolean
  isPaused?: boolean
  theme?: ThemeColor
  effectiveMetric?: DistanceMetric
  onSelect: (path: string) => void
  onHover: (hover: boolean) => void
}

/**
 * Selects a marble index strictly different from `excludeIndex` when multiple marbles exist.
 */
export function pickDistinctMarbleIndex(
  excludeIndex: number,
  totalCount: number,
  rng: () => number = Math.random
): number {
  if (totalCount <= 1) return 0
  const offset = 1 + Math.floor(rng() * (totalCount - 1))
  return (excludeIndex + offset) % totalCount
}

const MARBLE_RADIUS = 0.21
const MARBLE_CHROMATIC_STRENGTH = 0.025

/**
 * Renders a continuously rotating 3D ornament marble from `/marbles` on a home geo vertex.
 * Hovering and glitching share the exact same effect: `1.12x` scale pop, positional/shear/spin
 * jitter, 45ms texture cycling, RGB chromatic aberration, and settling onto a different marble image.
 */
export const MarbleBadge: React.FC<MarbleBadgeProps> = ({
  path,
  position,
  scale = 1,
  opacity = 1,
  normalizedDepth,
  isHovered,
  isExpanded,
  isGlitching = false,
  isPaused = false,
  theme,
  effectiveMetric = 'euclid',
  onSelect,
  onHover,
}) => {
  const { gl } = useThree()
  const maxAnisotropy = Math.min(4, gl?.capabilities?.getMaxAnisotropy?.() ?? 2)
  const primaryColorHex = theme?.primary ?? '#e2f872'

  const itemGroupRef = useRef<THREE.Group>(null)
  const innerGroupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.floor(Math.random() * MARBLE_SPECS.length)
  )
  const latestPropsRef = useRef({
    isHovered,
    isGlitching,
    isPaused,
    scale,
    opacity,
    normalizedDepth,
  })
  latestPropsRef.current = {
    isHovered,
    isGlitching,
    isPaused,
    scale,
    opacity,
    normalizedDepth,
  }
  const activeIndexRef = useRef<number>(activeIndex)
  const preEffectIndexRef = useRef<number>(activeIndex)
  const wasEffectActiveRef = useRef<boolean>(false)
  const frameTimerRef = useRef<number>(0)

  const marbleTexturesRef = useRef<(THREE.Texture | null)[]>(
    MARBLE_SPECS.map(() => null)
  )

  const worldPos = useRef(new THREE.Vector3())
  const telemetryScratch = useRef<TelemetryScratch>({
    viewPos: new THREE.Vector3(),
    originViewPos: new THREE.Vector3(),
    camDir: new THREE.Vector3(),
    toBadge: new THREE.Vector3(),
    lastDist: -1,
    lastX: -999,
    lastY: -999,
    lastZ: -999,
  })

  const sphereGeo = useMemo(() => new THREE.SphereGeometry(MARBLE_RADIUS, 36, 28), [])

  const initialSpec = MARBLE_SPECS[activeIndex] ?? MARBLE_SPECS[0]
  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uHasMap: { value: false },
      uImageAspect: { value: initialSpec.imageAspect },
      uSwirlPhase: { value: initialSpec.swirlPhase },
      uThemeColor: { value: new THREE.Color(primaryColorHex).convertLinearToSRGB() },
      uWrapMode: { value: MARBLE_WRAP_MODE_INDEX[DEFAULT_MARBLES_PARAMS.marbleWrapMode] },
      uWrapZoom: { value: DEFAULT_MARBLES_PARAMS.marbleWrapZoom },
      uFisheye: { value: DEFAULT_MARBLES_PARAMS.marbleFisheye },
      uSwirlIntensity: { value: DEFAULT_MARBLES_PARAMS.marbleSwirlIntensity },
      uGloss: { value: DEFAULT_MARBLES_PARAMS.marbleGloss },
      uOpacity: { value: 1.0 },
      uGlitchOffset: { value: new THREE.Vector2(0, 0) },
      uGlitchIntensity: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const applyMarbleTexture = (idx: number) => {
    const spec = MARBLE_SPECS[idx] ?? MARBLE_SPECS[0]
    const tex = marbleTexturesRef.current[idx] ?? null
    uniforms.uImageAspect.value = spec.imageAspect
    uniforms.uSwirlPhase.value = spec.swirlPhase
    if (tex) {
      uniforms.uMap.value = tex
      uniforms.uHasMap.value = true
    }
    if (matRef.current?.uniforms) {
      matRef.current.uniforms.uImageAspect.value = spec.imageAspect
      matRef.current.uniforms.uSwirlPhase.value = spec.swirlPhase
      if (tex) {
        matRef.current.uniforms.uMap.value = tex
        matRef.current.uniforms.uHasMap.value = true
      }
    }
  }

  // Load all 14 marble textures with explicit GPU disposal
  useEffect(() => {
    if (typeof Image === 'undefined') return
    let active = true
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')

    MARBLE_SPECS.forEach((spec, idx) => {
      loader.load(
        spec.imageUrl,
        (tex) => {
          if (!active) {
            tex.dispose()
            return
          }
          tex.colorSpace = THREE.NoColorSpace
          tex.generateMipmaps = true
          tex.minFilter = THREE.LinearMipmapLinearFilter
          tex.magFilter = THREE.LinearFilter
          tex.anisotropy = maxAnisotropy
          marbleTexturesRef.current[idx] = tex
          if (idx === activeIndexRef.current) {
            applyMarbleTexture(idx)
          }
        },
        undefined,
        () => {}
      )
    })

    return () => {
      active = false
      marbleTexturesRef.current.forEach((tex) => tex?.dispose())
      marbleTexturesRef.current = MARBLE_SPECS.map(() => null)
      sphereGeo.dispose()
      matRef.current?.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxAnisotropy, sphereGeo])

  useEffect(() => {
    uniforms.uThemeColor.value.set(primaryColorHex).convertLinearToSRGB()
    if (matRef.current?.uniforms) {
      matRef.current.uniforms.uThemeColor.value.set(primaryColorHex).convertLinearToSRGB()
    }
  }, [primaryColorHex, uniforms])

  // Swap marble image on glitch/hover start & settle onto a new resting marble on end
  useEffect(() => {
    const activeEffect = (isGlitching || isHovered) && !isPaused && !isReducedMotionEnabled()

    if (activeEffect && !wasEffectActiveRef.current) {
      preEffectIndexRef.current = activeIndexRef.current
      const nextIdx = pickDistinctMarbleIndex(activeIndexRef.current, MARBLE_SPECS.length)
      activeIndexRef.current = nextIdx
      setActiveIndex(nextIdx)
      applyMarbleTexture(nextIdx)
      frameTimerRef.current = 1.0
    } else if (!activeEffect && wasEffectActiveRef.current) {
      const restingIdx = pickDistinctMarbleIndex(preEffectIndexRef.current, MARBLE_SPECS.length)
      activeIndexRef.current = restingIdx
      setActiveIndex(restingIdx)
      applyMarbleTexture(restingIdx)
      if (matRef.current?.uniforms) {
        matRef.current.uniforms.uGlitchIntensity.value = 0
        matRef.current.uniforms.uGlitchOffset.value.set(0, 0)
      }
    }

    wasEffectActiveRef.current = activeEffect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGlitching, isHovered, isPaused])

  useFrame(({ camera }, delta) => {
    if (!itemGroupRef.current) return

    if (position !== undefined) {
      if (Array.isArray(position)) {
        itemGroupRef.current.position.set(position[0], position[1], position[2])
      } else {
        itemGroupRef.current.position.copy(position)
      }
    }

    itemGroupRef.current.getWorldPosition(worldPos.current)
    const distToCamera = computeBadgeCameraDistance(
      camera,
      worldPos.current,
      effectiveMetric,
      telemetryScratch.current
    )

    const {
      isHovered: curHovered,
      isGlitching: curGlitching,
      isPaused: curPaused,
      scale: curScale,
      opacity: curOpacity,
      normalizedDepth: curNormalizedDepth,
    } = latestPropsRef.current

    const computedDepth = THREE.MathUtils.clamp((8.4 - distToCamera) / 4.8, 0, 1)
    const currentDepth = typeof curNormalizedDepth === 'number' ? curNormalizedDepth : computedDepth

    const reducedMotion = isReducedMotionEnabled()
    const effectActive = (curGlitching || curHovered) && !curPaused && !reducedMotion
    const hoverScaleMult = effectActive ? 1.12 : 1.0

    itemGroupRef.current.scale.setScalar(curScale * hoverScaleMult)
    itemGroupRef.current.renderOrder = Math.round(currentDepth * 100)

    // Continuous 3D marble rotation (frozen when paused)
    if (meshRef.current && !curPaused) {
      const effectSpinJitter = effectActive ? THREE.MathUtils.randFloatSpread(0.14) : 0
      meshRef.current.rotation.y += delta * 0.75 + effectSpinJitter
      meshRef.current.rotation.x += delta * 0.35 + effectSpinJitter * 0.5
    }

    // Unified glitch & hover shear/translation jitter
    if (innerGroupRef.current) {
      if (effectActive) {
        innerGroupRef.current.position.set(
          THREE.MathUtils.randFloatSpread(0.14),
          THREE.MathUtils.randFloatSpread(0.06),
          0
        )
        innerGroupRef.current.scale.set(
          1 + THREE.MathUtils.randFloatSpread(0.35),
          1 + THREE.MathUtils.randFloatSpread(0.22),
          1
        )
      } else {
        innerGroupRef.current.position.set(0, 0, 0)
        innerGroupRef.current.scale.set(1, 1, 1)
      }
    }

    const alpha =
      typeof curOpacity === 'object' && curOpacity !== null && 'current' in curOpacity
        ? (curOpacity as React.MutableRefObject<number>).current
        : typeof curOpacity === 'number'
          ? curOpacity
          : 1

    const mat = matRef.current
    if (mat?.uniforms) {
      mat.uniforms.uOpacity.value = alpha
      mat.transparent = alpha < 0.99
      mat.depthWrite = alpha >= 0.99

      if (effectActive) {
        frameTimerRef.current += delta
        if (frameTimerRef.current >= 0.045 || mat.uniforms.uGlitchIntensity.value === 0) {
          frameTimerRef.current = 0
          const cycledIdx = (activeIndexRef.current + 1) % MARBLE_SPECS.length
          activeIndexRef.current = cycledIdx
          applyMarbleTexture(cycledIdx)

          mat.uniforms.uGlitchIntensity.value = 1.0
          mat.uniforms.uGlitchOffset.value.set(
            THREE.MathUtils.randFloatSpread(MARBLE_CHROMATIC_STRENGTH * 2.2),
            THREE.MathUtils.randFloatSpread(MARBLE_CHROMATIC_STRENGTH * 0.9)
          )
        }
      } else if (mat.uniforms.uGlitchIntensity.value !== 0) {
        mat.uniforms.uGlitchIntensity.value = 0
        mat.uniforms.uGlitchOffset.value.set(0, 0)
      }
    }
  })

  const currentSpec = MARBLE_SPECS[activeIndex] ?? MARBLE_SPECS[0]

  return (
    <group ref={itemGroupRef} data-testid="marble-badge-group" name={`marble-badge-group-${currentSpec.id}`}>
      <group ref={innerGroupRef}>
        <mesh
          ref={meshRef}
          geometry={sphereGeo}
          name={currentSpec.id}
          userData={{ marbleId: currentSpec.id }}
          data-testid="marble-badge-mesh"
          onClick={(e) => {
            if (!isExpanded) return
            e.stopPropagation()
            onSelect(path)
          }}
          onPointerOver={(e) => {
            if (!isExpanded) return
            e.stopPropagation()
            onHover(true)
            if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
          }}
          onPointerOut={(e) => {
            e.stopPropagation()
            onHover(false)
            if (typeof document !== 'undefined') document.body.style.cursor = 'auto'
          }}
        >
          <shaderMaterial
            ref={matRef}
            vertexShader={ORNAMENT_MARBLE_VERTEX_SHADER}
            fragmentShader={ORNAMENT_MARBLE_FRAGMENT_SHADER}
            uniforms={uniforms}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}
