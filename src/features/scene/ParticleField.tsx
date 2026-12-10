import React, { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ThemeColor } from '@/context/ThemeContext'
import { createCanvas2DTexture } from '@/utils/webglUtils'
import {
  buildStarFieldBuffers,
  computeStarColors,
} from '@/features/scene/particleFieldMath'

export interface ParticleFieldProps {
  count?: number
  theme?: ThemeColor
  isPaused?: boolean
}

export const ParticleField: React.FC<ParticleFieldProps> = ({
  count = 750,
  theme,
  isPaused = false,
}) => {
  const pointsRef = useRef<THREE.Points>(null)
  const geomRef = useRef<THREE.BufferGeometry>(null)

  // Procedural soft circular star texture in pure white for clean chromatic tinting
  const starTexture = useMemo(
    () =>
      createCanvas2DTexture(64, 64, (ctx) => {
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
        gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.95)')
        gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.35)')
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')

        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, 64, 64)
      }),
    []
  )

  // WebGL texture cleanup
  useEffect(() => {
    return () => {
      starTexture?.dispose()
    }
  }, [starTexture])

  // Static positions and per-particle visual properties (brightness, white-core mix, spectral jitter)
  const [positions, particleMeta] = useMemo(() => buildStarFieldBuffers(count), [count])

  // Buffer color array representing live colors on the GPU
  const colors = useMemo(() => new Float32Array(count * 3), [count])

  // Target colors derived from active theme primary color
  const targetColors = useMemo(() => {
    return computeStarColors(count, theme?.primary ?? '#e2f872', particleMeta)
  }, [count, theme?.primary, particleMeta])

  // Flag indicating whether star color lerping has fully converged
  const isSettled = useRef(true)
  const prevPrimaryRef = useRef(theme?.primary)
  const initializedColorsRef = useRef<Float32Array | null>(null)

  useEffect(() => {
    if (prevPrimaryRef.current !== theme?.primary) {
      prevPrimaryRef.current = theme?.primary
      isSettled.current = false
    }
  }, [theme?.primary])

  // Initialize buffer array with target colors immediately on mount or count buffer reallocation
  if (initializedColorsRef.current !== colors) {
    colors.set(targetColors)
    initializedColorsRef.current = colors
    isSettled.current = true
  }

  useFrame((_, delta) => {
    if (!isPaused && pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.008
      pointsRef.current.rotation.x += delta * 0.004
    }

    // Smoothly lerp star colors toward active theme targets; skip entirely once settled
    if (!isSettled.current && geomRef.current) {
      const colorAttr = geomRef.current.attributes.color as THREE.BufferAttribute | undefined
      if (!colorAttr) return

      let hasChanges = false
      const lerpSpeed = Math.min(delta * 5.0, 1.0)
      const array = colorAttr.array as Float32Array

      for (let i = 0; i < count * 3; i++) {
        const diff = targetColors[i] - array[i]
        if (Math.abs(diff) > 0.002) {
          array[i] += diff * lerpSpeed
          hasChanges = true
        } else if (diff !== 0) {
          array[i] = targetColors[i]
          hasChanges = true
        }
      }

      if (hasChanges) {
        colorAttr.needsUpdate = true
      } else {
        isSettled.current = true
      }
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.22}
        map={starTexture || undefined}
        vertexColors
        transparent
        opacity={0.95}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}
