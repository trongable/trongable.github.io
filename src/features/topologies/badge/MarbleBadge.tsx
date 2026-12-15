import React, { useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import type { DistanceMetric } from '@/context/DebugDistanceContext'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import {
  MARBLE_DEFAULT_CHROMATIC_STRENGTH,
  MARBLE_GLITCH_SCALE_POP,
  MARBLE_GLITCH_STEP_SECONDS,
  ORNAMENT_MARBLE_FRAGMENT_SHADER,
  ORNAMENT_MARBLE_VERTEX_SHADER,
  resetMarbleGlitchUniforms,
  stepMarbleGlitchOffset,
} from '@/features/marbles/shaders/ornamentMarbleShader'
import { useOrnamentMarbleMaterial } from '@/features/marbles/shaders/useOrnamentMarbleMaterial'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'
import { resolveNumericOrRef } from '@/features/topologies/math/topologyHelpers'
import {
  createTelemetryScratch,
  syncBadgeWorldPositionAndDepth,
} from '@/features/topologies/badge/badgeTelemetry'
import { useMarbleBadgeTextures } from '@/features/topologies/badge/useMarbleBadgeTextures'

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

const MARBLE_RADIUS = 0.21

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
  const maxAnisotropy = useMemo(() => getClampedMaxAnisotropy(gl), [gl])
  const primaryColorHex = theme?.primary ?? '#e2f872'

  const itemGroupRef = useRef<THREE.Group>(null)
  const innerGroupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.Mesh>(null)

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

  const worldPos = useRef(new THREE.Vector3())
  const telemetryScratch = useRef(createTelemetryScratch())

  const sphereGeo = useMemo(() => new THREE.SphereGeometry(MARBLE_RADIUS, 36, 28), [])

  const initialSpec = MARBLE_SPECS[activeIndex] ?? MARBLE_SPECS[0]
  const { matRef, uniforms } = useOrnamentMarbleMaterial(initialSpec, primaryColorHex)

  const applyMarbleTexture = useMarbleBadgeTextures({
    maxAnisotropy,
    uniforms,
    matRef,
    activeIndexRef,
    preEffectIndexRef,
    wasEffectActiveRef,
    frameTimerRef,
    setActiveIndex,
    isGlitching,
    isHovered,
    isPaused,
  })

  React.useEffect(() => {
    return () => {
      sphereGeo.dispose()
    }
  }, [sphereGeo])

  useFrame(({ camera }, delta) => {
    if (!itemGroupRef.current) return

    const {
      isHovered: curHovered,
      isGlitching: curGlitching,
      isPaused: curPaused,
      scale: curScale,
      opacity: curOpacity,
      normalizedDepth: curNormalizedDepth,
    } = latestPropsRef.current

    const { currentDepth } = syncBadgeWorldPositionAndDepth(
      itemGroupRef.current,
      position,
      camera,
      effectiveMetric,
      curNormalizedDepth,
      worldPos.current,
      telemetryScratch.current
    )

    const reducedMotion = isReducedMotionEnabled()
    const effectActive = (curGlitching || curHovered) && !curPaused && !reducedMotion
    const hoverScaleMult = effectActive ? MARBLE_GLITCH_SCALE_POP : 1.0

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

    const alpha = resolveNumericOrRef(curOpacity)

    const mat = matRef.current
    if (mat?.uniforms) {
      mat.uniforms.uOpacity.value = alpha
      mat.transparent = alpha < 0.99
      mat.depthWrite = alpha >= 0.99

      if (effectActive) {
        frameTimerRef.current += delta
        if (
          frameTimerRef.current >= MARBLE_GLITCH_STEP_SECONDS ||
          mat.uniforms.uGlitchIntensity.value === 0
        ) {
          frameTimerRef.current = 0
          const cycledIdx = (activeIndexRef.current + 1) % MARBLE_SPECS.length
          activeIndexRef.current = cycledIdx
          applyMarbleTexture(cycledIdx)
          stepMarbleGlitchOffset(mat, MARBLE_DEFAULT_CHROMATIC_STRENGTH)
        }
      } else if (mat.uniforms.uGlitchIntensity.value !== 0) {
        resetMarbleGlitchUniforms(mat)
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
