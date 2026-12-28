import React, { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  computeCameraHorizontalBasis,
  computeStudioLightPositions,
  type StudioLightPositions,
} from '@/features/angel/data/angelStudioMath'

export interface StudioLightRigProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>
  lightAzimuthDeg?: number
  lightElevationDeg?: number
  lightFollowCamera?: boolean
  keyLightIntensity?: number
  rimLightIntensity?: number
  ambientIntensity?: number
  rimColorHex?: string
  hemiSkyHex?: string
  hemiGroundHex?: string
}

/**
 * 3-point toy studio lighting rig with configurable spherical light position,
 * optional camera-orbit tracking, and landscape-tinted fill/rim colors.
 */
export const StudioLightRig: React.FC<StudioLightRigProps> = ({
  controlsRef,
  lightAzimuthDeg = 38,
  lightElevationDeg = 45,
  lightFollowCamera = true,
  keyLightIntensity = 1.6,
  rimLightIntensity = 0.65,
  ambientIntensity = 1.1,
  rimColorHex = '#d4adf0',
  hemiSkyHex = '#fff8f0',
  hemiGroundHex = '#2a2736',
}) => {
  const { camera, invalidate } = useThree()
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const keyTargetRef = useRef(new THREE.Object3D())
  const basisRef = useRef({ dirX: 0, dirZ: 1, rightX: 1, rightZ: 0 })
  const lightPosRef = useRef<StudioLightPositions>({
    keyX: 2.5,
    keyY: 4.0,
    keyZ: 3.2,
    rimX: -2.0,
    rimY: 2.1,
    rimZ: -2.56,
  })

  useEffect(() => {
    invalidate()
  }, [
    invalidate,
    lightAzimuthDeg,
    lightElevationDeg,
    lightFollowCamera,
    keyLightIntensity,
    rimLightIntensity,
    ambientIntensity,
    rimColorHex,
    hemiSkyHex,
    hemiGroundHex,
  ])

  useFrame(() => {
    const keyLight = keyLightRef.current
    const rimLight = rimLightRef.current
    if (!keyLight && !rimLight) return

    const target = controlsRef.current?.target
    const tx = target ? target.x : 0
    const ty = target ? target.y : 0
    const tz = target ? target.z : 0

    computeCameraHorizontalBasis(camera.position.x, camera.position.z, tx, tz, basisRef.current)
    computeStudioLightPositions(
      lightAzimuthDeg,
      lightElevationDeg,
      lightFollowCamera,
      basisRef.current,
      tx,
      ty,
      tz,
      lightPosRef.current
    )

    const pos = lightPosRef.current

    if (keyLight) {
      keyLight.position.set(pos.keyX, pos.keyY, pos.keyZ)
      keyTargetRef.current.position.set(tx, ty, tz)
      keyTargetRef.current.updateMatrixWorld()
      keyLight.target = keyTargetRef.current
    }

    if (rimLight) {
      rimLight.position.set(pos.rimX, pos.rimY, pos.rimZ)
    }
  })

  return (
    <>
      <primitive object={keyTargetRef.current} />
      <hemisphereLight args={[hemiSkyHex, hemiGroundHex, ambientIntensity]} />
      <directionalLight
        ref={keyLightRef}
        position={[2.5, 4.0, 3.2]}
        intensity={keyLightIntensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-bias={-0.0005}
        shadow-normalBias={0.045}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.8}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-2.0, 2.1, -2.56]}
        intensity={rimLightIntensity}
        color={rimColorHex}
      />
    </>
  )
}
