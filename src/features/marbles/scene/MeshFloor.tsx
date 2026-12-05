import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { ABOUT_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'

export interface FloorCursorState {
  x: number
  z: number
  active: boolean
}

export interface MeshFloorProps {
  theme: ThemeColor
  floorY?: number
  floorCursorRef?: React.RefObject<FloorCursorState>
  params?: MarblesSceneParams
  skateparkActive?: boolean
}

const FLOOR_VERTEX_SHADER = `
varying vec3 vWorldPos;
uniform vec2 uCursorXZ;
uniform float uCursorActive;
uniform float uLensStrength;
uniform float uLensRadius;
uniform float uLensSign;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);

  if (uCursorActive > 0.001) {
    // Gaussian displacement around cursor
    float dist = length(wp.xz - uCursorXZ);
    float r = max(0.5, uLensRadius);
    float gaussian = exp(-(dist * dist) / (2.0 * r * r));
    float displacement = gaussian * uLensStrength * uCursorActive * uLensSign;
    wp.y += displacement;
  }

  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FLOOR_FRAGMENT_SHADER = `
uniform vec3 uColor;
uniform float uFadeExpansion;
varying vec3 vWorldPos;
void main() {
  vec2 center = mix(vec2(0.0, 1.0), vec2(0.0, -2.3), uFadeExpansion);
  float inner = mix(4.5, 9.2, uFadeExpansion);
  float outer = mix(13.5, 19.0, uFadeExpansion);
  float dist = length(vWorldPos.xz - center);
  float fade = 1.0 - smoothstep(inner, outer, dist);
  if (fade < 0.01) discard;
  gl_FragColor = vec4(uColor, fade * 0.34);
  #include <colorspace_fragment>
}
`

export const MeshFloor: React.FC<MeshFloorProps> = React.memo(({
  theme,
  floorY = ABOUT_FLOOR_Y,
  floorCursorRef,
  params = DEFAULT_MARBLES_PARAMS,
  skateparkActive = false,
}) => {
  const gridMatRef = useRef<THREE.ShaderMaterial>(null)
  const backingMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const cursorActiveRef = useRef(0)

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(theme.primary) },
      uFadeExpansion: { value: skateparkActive ? 1.0 : 0.0 },
      uCursorXZ: { value: new THREE.Vector2(0, 0) },
      uCursorActive: { value: 0 },
      uLensStrength: { value: params.floorLensStrength },
      uLensRadius: { value: params.floorLensRadius },
      uLensSign: { value: params.floorLensMode === 'concave' ? -1.0 : 1.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const { gridGeo, backingGeo } = useMemo(() => {
    const halfW = 16
    const minZ = -18
    const maxZ = 10
    const step = 0.75

    const points: THREE.Vector3[] = []
    for (let x = -halfW; x <= halfW + 0.001; x += step) {
      for (let z = minZ; z < maxZ - 0.001; z += step) {
        const nextZ = Math.min(maxZ, z + step)
        points.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 0, nextZ))
      }
    }
    for (let z = minZ; z <= maxZ + 0.001; z += step) {
      for (let x = -halfW; x < halfW - 0.001; x += step) {
        const nextX = Math.min(halfW, x + step)
        points.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(nextX, 0, z))
      }
    }

    const gGeo = new THREE.BufferGeometry().setFromPoints(points)
    const bGeo = new THREE.PlaneGeometry(halfW * 2, maxZ - minZ, 1, 1)
    bGeo.rotateX(-Math.PI / 2)

    return { gridGeo: gGeo, backingGeo: bGeo }
  }, [])

  useEffect(() => {
    uniforms.uColor.value.set(theme.primary)
    if (gridMatRef.current?.uniforms) {
      gridMatRef.current.uniforms.uColor.value.set(theme.primary)
    }
  }, [theme.primary, uniforms])

  useEffect(() => {
    const isOff = params.floorLensMode === 'off'
    const sign = params.floorLensMode === 'concave' ? -1.0 : 1.0

    uniforms.uLensStrength.value = isOff ? 0 : params.floorLensStrength
    uniforms.uLensRadius.value = params.floorLensRadius
    uniforms.uLensSign.value = sign

    if (gridMatRef.current?.uniforms) {
      gridMatRef.current.uniforms.uLensStrength.value = isOff ? 0 : params.floorLensStrength
      gridMatRef.current.uniforms.uLensRadius.value = params.floorLensRadius
      gridMatRef.current.uniforms.uLensSign.value = sign
    }
  }, [params.floorLensMode, params.floorLensStrength, params.floorLensRadius, uniforms])

  useEffect(() => {
    return () => {
      gridGeo.dispose()
      backingGeo.dispose()
      gridMatRef.current?.dispose()
      backingMatRef.current?.dispose()
    }
  }, [gridGeo, backingGeo])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const cursor = floorCursorRef?.current
    const isActive = cursor?.active && params.floorLensMode !== 'off'
    const targetCursor = isActive ? 1 : 0
    if (Math.abs(targetCursor - cursorActiveRef.current) > 0.0005) {
      cursorActiveRef.current = THREE.MathUtils.damp(
        cursorActiveRef.current,
        targetCursor,
        isActive ? 10 : 5.5,
        dt
      )
    } else {
      cursorActiveRef.current = targetCursor
    }

    if (gridMatRef.current?.uniforms) {
      const targetFade = skateparkActive ? 1.0 : 0.0
      const curFade = gridMatRef.current.uniforms.uFadeExpansion.value
      if (Math.abs(targetFade - curFade) > 0.0005) {
        gridMatRef.current.uniforms.uFadeExpansion.value = THREE.MathUtils.damp(
          curFade,
          targetFade,
          5,
          dt
        )
      } else {
        gridMatRef.current.uniforms.uFadeExpansion.value = targetFade
      }
      gridMatRef.current.uniforms.uCursorActive.value = cursorActiveRef.current
      if (cursor && isActive) {
        gridMatRef.current.uniforms.uCursorXZ.value.set(cursor.x, cursor.z)
      }
    }
  })

  return (
    <group position={[0, floorY, 0]} data-testid="marbles-mesh-floor">
      <mesh geometry={backingGeo} position={[0, -0.005, -4]} renderOrder={0}>
        <meshBasicMaterial
          ref={backingMatRef}
          color="#15141a"
          transparent={true}
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>
      <lineSegments geometry={gridGeo} renderOrder={1}>
        <shaderMaterial
          ref={gridMatRef}
          vertexShader={FLOOR_VERTEX_SHADER}
          fragmentShader={FLOOR_FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent={true}
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
    </group>
  )
})
