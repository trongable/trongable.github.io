import React, { useEffect, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CameraElevation } from '@/context/DebugDistanceContext'
import {
  CameraAngles,
  DEFAULT_ELEVATED_PITCH,
  DEFAULT_ELEVATED_DIST,
  DEFAULT_EYE_LEVEL_DIST,
  ELEVATED_CAMERA_POS,
  EYE_LEVEL_CAMERA_POS,
  writeSphericalCameraPosition,
} from '@/features/scene/cameraMath'

const EPSILON = 0.0002

interface CameraControllerProps {
  cameraElevation?: CameraElevation
  isPaused?: boolean
  cameraAngles?: CameraAngles
}

/**
 * Drives camera perspective angle:
 * - When paused: spherical camera orbit around (0, 0, 0) via yaw, pitch, distance angles
 * - When running:
 *   - 'elevated' (default): 25-degree perspective angle above the scene [0, 2.55, 5.45]
 *   - 'eye-level': 0-degree pure horizontal eye-level perspective [0, 0, 6.0] looking straight into (0, 0, 0)
 *   with subtle parallax and idle convergence threshold.
 */
export const CameraController: React.FC<CameraControllerProps> = ({
  cameraElevation = 'elevated',
  isPaused = false,
  cameraAngles,
}) => {
  const { camera, pointer, invalidate } = useThree()
  const targetPosRef = useRef(new THREE.Vector3())

  // Invalidate on-demand frame whenever inspection angles change while paused
  useEffect(() => {
    if (isPaused && typeof invalidate === 'function') {
      invalidate()
    }
  }, [isPaused, cameraElevation, cameraAngles?.yaw, cameraAngles?.pitch, cameraAngles?.distance, invalidate])

  useFrame(() => {
    if (isPaused) {
      const isEyeLevel = cameraElevation === 'eye-level'
      const yaw = cameraAngles?.yaw ?? 0
      const pitch = cameraAngles?.pitch ?? (isEyeLevel ? 0 : DEFAULT_ELEVATED_PITCH)
      const dist = cameraAngles?.distance ?? (isEyeLevel ? DEFAULT_EYE_LEVEL_DIST : DEFAULT_ELEVATED_DIST)

      writeSphericalCameraPosition(yaw, pitch, dist, targetPosRef.current)

      camera.position.copy(targetPosRef.current)
      camera.lookAt(0, 0, 0)
      if (typeof camera.updateMatrixWorld === 'function') {
        camera.updateMatrixWorld()
      }
      return
    }

    const isEyeLevel = cameraElevation === 'eye-level'
    const targetX = pointer.x * 0.35
    const targetY = isEyeLevel ? pointer.y * 0.20 : ELEVATED_CAMERA_POS[1] + pointer.y * 0.20
    const targetZ = isEyeLevel ? EYE_LEVEL_CAMERA_POS[2] : ELEVATED_CAMERA_POS[2]

    if (
      Math.abs(camera.position.x - targetX) > EPSILON ||
      Math.abs(camera.position.y - targetY) > EPSILON ||
      Math.abs(camera.position.z - targetZ) > EPSILON
    ) {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.06)
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.06)
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.06)
      camera.lookAt(0, 0, 0)
      if (typeof camera.updateMatrixWorld === 'function') {
        camera.updateMatrixWorld()
      }
    }
  })

  return null
}
