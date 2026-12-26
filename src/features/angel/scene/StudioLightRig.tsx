import React, { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { computeCameraHorizontalBasis } from '@/features/angel/data/angelStudioMath'

/**
 * Camera-linked 3-point toy studio lighting rig so shadows shift naturally on orbit.
 */
export const StudioLightRig: React.FC<{
  controlsRef: React.RefObject<OrbitControlsImpl | null>
}> = ({ controlsRef }) => {
  const { camera } = useThree()
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const keyTargetRef = useRef(new THREE.Object3D())
  const basisRef = useRef({ dirX: 0, dirZ: 1, rightX: 1, rightZ: 0 })

  useFrame(() => {
    const keyLight = keyLightRef.current
    const rimLight = rimLightRef.current
    if (!keyLight && !rimLight) return

    const target = controlsRef.current?.target
    const tx = target ? target.x : 0
    const ty = target ? target.y : 0
    const tz = target ? target.z : 0

    computeCameraHorizontalBasis(camera.position.x, camera.position.z, tx, tz, basisRef.current)
    const { dirX, dirZ, rightX, rightZ } = basisRef.current

    if (keyLight) {
      keyLight.position.set(tx + dirX * 3.2 + rightX * 2.5, ty + 4.0, tz + dirZ * 3.2 + rightZ * 2.5)
      keyTargetRef.current.position.set(tx, ty, tz)
      keyTargetRef.current.updateMatrixWorld()
      keyLight.target = keyTargetRef.current
    }

    if (rimLight) {
      rimLight.position.set(tx - dirX * 2.0 - rightX * 2.5, ty + 1.5, tz - dirZ * 2.0 - rightZ * 2.5)
    }
  })

  return (
    <>
      <primitive object={keyTargetRef.current} />
      <hemisphereLight args={['#fff8f0', '#2a2736', 1.1]} />
      <directionalLight
        ref={keyLightRef}
        position={[2.5, 4.0, 3.2]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-bias={-0.0005}
        shadow-normalBias={0.045}
        shadow-camera-left={-1.3}
        shadow-camera-right={1.3}
        shadow-camera-top={1.3}
        shadow-camera-bottom={-1.3}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-2.5, 1.5, -2.0]}
        intensity={0.65}
        color="#d4adf0"
      />
    </>
  )
}
