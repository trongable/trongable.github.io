import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { MARBLE_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import { MarblesSceneParams, DEFAULT_MARBLES_PARAMS } from '@/features/marbles/data/marblesTunerConfig'
import {
  FLOOR_LENS_UNIFORMS_GLSL,
  createFloorLensUniforms,
  syncFloorLensConfigUniforms,
  syncFloorLensFrameUniforms,
} from '@/features/marbles/shaders/floorLensShader'

export interface FloorCursorState {
  x: number
  z: number
  active: boolean
  intensity?: number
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
${FLOOR_LENS_UNIFORMS_GLSL}

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y += computeFloorLensDisplacement(wp.xz);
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
  float inner = mix(6.0, 18.5, uFadeExpansion);
  float outer = mix(15.5, 28.0, uFadeExpansion);
  float dist = length(vWorldPos.xz - center);
  float fade = 1.0 - smoothstep(inner, outer, dist);
  if (fade < 0.01) discard;
  gl_FragColor = vec4(uColor, fade * 0.34);
  #include <colorspace_fragment>
}
`

const FLOOR_BACKING_FRAGMENT_SHADER = `
uniform vec3 uBackingColor;
uniform float uOpacity;
void main() {
  gl_FragColor = vec4(uBackingColor, uOpacity);
  #include <colorspace_fragment>
}
`

export const MeshFloor: React.FC<MeshFloorProps> = React.memo(({
  theme,
  floorY = MARBLE_FLOOR_Y,
  floorCursorRef,
  params = DEFAULT_MARBLES_PARAMS,
  skateparkActive = false,
}) => {
  const cursorActiveRef = useRef(0)

  const gridMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: FLOOR_VERTEX_SHADER,
        fragmentShader: FLOOR_FRAGMENT_SHADER,
        uniforms: {
          uColor: { value: new THREE.Color(theme.primary) },
          uFadeExpansion: { value: skateparkActive ? 1.0 : 0.0 },
          ...createFloorLensUniforms(params),
        },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const backingMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: FLOOR_VERTEX_SHADER,
        fragmentShader: FLOOR_BACKING_FRAGMENT_SHADER,
        uniforms: {
          uBackingColor: { value: new THREE.Color('#15141a') },
          uOpacity: { value: 0.85 },
          ...createFloorLensUniforms(params),
        },
        transparent: true,
        depthWrite: false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const { gridGeo, backingGeo } = useMemo(() => {
    const halfW = 24
    const minZ = -24
    const maxZ = 18
    const step = 0.75

    const xCount = Math.floor((halfW * 2 + 0.001) / step) + 1
    const zSegs = Math.ceil((maxZ - minZ - 0.001) / step)
    const zCount = Math.floor((maxZ - minZ + 0.001) / step) + 1
    const xSegs = Math.ceil((halfW * 2 - 0.001) / step)
    const totalFloats = (xCount * zSegs + zCount * xSegs) * 6

    const positions = new Float32Array(totalFloats)
    let offset = 0

    for (let x = -halfW; x <= halfW + 0.001; x += step) {
      for (let z = minZ; z < maxZ - 0.001; z += step) {
        const nextZ = Math.min(maxZ, z + step)
        positions[offset++] = x
        positions[offset++] = 0
        positions[offset++] = z
        positions[offset++] = x
        positions[offset++] = 0
        positions[offset++] = nextZ
      }
    }
    for (let z = minZ; z <= maxZ + 0.001; z += step) {
      for (let x = -halfW; x < halfW - 0.001; x += step) {
        const nextX = Math.min(halfW, x + step)
        positions[offset++] = x
        positions[offset++] = 0
        positions[offset++] = z
        positions[offset++] = nextX
        positions[offset++] = 0
        positions[offset++] = z
      }
    }

    const gGeo = new THREE.BufferGeometry()
    gGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(offset === totalFloats ? positions : positions.subarray(0, offset), 3)
    )
    // Subdivide backing plane to match grid curvature so concave dips never occlude sunken marbles
    const bGeo = new THREE.PlaneGeometry(halfW * 2, maxZ - minZ, 64, 56)
    bGeo.rotateX(-Math.PI / 2)

    return { gridGeo: gGeo, backingGeo: bGeo }
  }, [])

  useEffect(() => {
    ;(gridMat.uniforms.uColor.value as THREE.Color).set(theme.primary)
  }, [theme.primary, gridMat])

  useEffect(() => {
    syncFloorLensConfigUniforms(gridMat.uniforms, params)
    syncFloorLensConfigUniforms(backingMat.uniforms, params)
  }, [
    params,
    params.floorLensMode,
    params.floorLensStrength,
    params.floorLensRadius,
    params.floorGravityWellStrength,
    gridMat,
    backingMat,
  ])

  useEffect(() => {
    return () => {
      gridGeo.dispose()
      backingGeo.dispose()
      gridMat.dispose()
      backingMat.dispose()
    }
  }, [gridGeo, backingGeo, gridMat, backingMat])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const cursor = floorCursorRef?.current
    const isActive = Boolean(cursor?.active) && params.floorLensMode !== 'off'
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

    if (cursor) {
      cursor.intensity = cursorActiveRef.current
    }

    const targetFade = skateparkActive ? 1.0 : 0.0
    const curFade = gridMat.uniforms.uFadeExpansion.value as number
    if (Math.abs(targetFade - curFade) > 0.0005) {
      gridMat.uniforms.uFadeExpansion.value = THREE.MathUtils.damp(curFade, targetFade, 5, dt)
    } else {
      gridMat.uniforms.uFadeExpansion.value = targetFade
    }

    const updateXZ = Boolean(cursor && isActive)
    syncFloorLensFrameUniforms(
      gridMat.uniforms,
      cursorActiveRef.current,
      cursor?.x ?? 0,
      cursor?.z ?? 0,
      updateXZ
    )
    syncFloorLensFrameUniforms(
      backingMat.uniforms,
      cursorActiveRef.current,
      cursor?.x ?? 0,
      cursor?.z ?? 0,
      updateXZ
    )
  })

  return (
    <group position={[0, floorY, 0]} data-testid="marbles-mesh-floor">
      <mesh
        geometry={backingGeo}
        material={backingMat}
        position={[0, -0.005, -3]}
        renderOrder={0}
      />
      <lineSegments geometry={gridGeo} material={gridMat} renderOrder={1} />
    </group>
  )
})
