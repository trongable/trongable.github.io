import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { ABOUT_FLOOR_Y } from '@/features/about/math/marblePhysics'

export interface MeshFloorProps {
  theme: ThemeColor
  floorY?: number
}

const FLOOR_VERTEX_SHADER = `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FLOOR_FRAGMENT_SHADER = `
uniform vec3 uColor;
varying vec3 vWorldPos;
void main() {
  float dist = length(vWorldPos.xz - vec2(0.0, 1.0));
  float fade = 1.0 - smoothstep(4.5, 13.5, dist);
  if (fade < 0.01) discard;
  gl_FragColor = vec4(uColor, fade * 0.34);
  #include <colorspace_fragment>
}
`

export const MeshFloor: React.FC<MeshFloorProps> = ({
  theme,
  floorY = ABOUT_FLOOR_Y,
}) => {
  const gridMatRef = useRef<THREE.ShaderMaterial>(null)
  const backingMatRef = useRef<THREE.MeshBasicMaterial>(null)

  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(theme.primary) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const { gridGeo, backingGeo } = useMemo(() => {
    const halfW = 14
    const minZ = -16
    const maxZ = 8
    const step = 0.7

    const points: THREE.Vector3[] = []
    for (let x = -halfW; x <= halfW + 0.001; x += step) {
      points.push(new THREE.Vector3(x, 0, minZ), new THREE.Vector3(x, 0, maxZ))
    }
    for (let z = minZ; z <= maxZ + 0.001; z += step) {
      points.push(new THREE.Vector3(-halfW, 0, z), new THREE.Vector3(halfW, 0, z))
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
    return () => {
      gridGeo.dispose()
      backingGeo.dispose()
      gridMatRef.current?.dispose()
      backingMatRef.current?.dispose()
    }
  }, [gridGeo, backingGeo])

  return (
    <group position={[0, floorY, 0]} data-testid="about-mesh-floor">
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
}
