import React, { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import {
  CAMERA_PRESETS,
  CameraFocusPreset,
  applySoftCameraFloor,
  computePortraitScale,
  lerpAngleShortest,
} from '@/features/angel/data/angelStudioMath'

const SETTLE_EPSILON = 0.005
const ORBIT_GLIDE_DAMPING = 8.5

interface StudioCameraRigProps {
  focusPreset: CameraFocusPreset
  focusSeq: number
  controlsRef: React.RefObject<OrbitControlsImpl | null>
  isTransitioningRef: React.MutableRefObject<boolean>
}

/**
 * Smoothly transitions the Angel Builder camera between focus presets with portrait framing.
 */
export const StudioCameraRig: React.FC<StudioCameraRigProps> = ({
  focusPreset,
  focusSeq,
  controlsRef,
  isTransitioningRef,
}) => {
  const { camera, size, invalidate } = useThree()
  const desiredPosRef = useRef(new THREE.Vector3())
  const desiredTargetRef = useRef(new THREE.Vector3())
  const offsetRef = useRef(new THREE.Vector3())
  const currentOffsetRef = useRef(new THREE.Vector3())
  const currentSphericalRef = useRef(new THREE.Spherical())
  const desiredSphericalRef = useRef(new THREE.Spherical())
  const hasInitializedRef = useRef(false)

  const aspect = size && size.height > 0 ? size.width / size.height : 1

  useEffect(() => {
    const preset = CAMERA_PRESETS[focusPreset] ?? CAMERA_PRESETS.full
    const portraitScale = computePortraitScale(aspect)

    desiredTargetRef.current.set(preset.target[0], preset.target[1], preset.target[2])
    offsetRef.current
      .set(
        preset.pos[0] - preset.target[0],
        preset.pos[1] - preset.target[1],
        preset.pos[2] - preset.target[2]
      )
      .multiplyScalar(portraitScale)
    desiredPosRef.current.copy(desiredTargetRef.current).add(offsetRef.current)
    desiredSphericalRef.current.setFromVector3(offsetRef.current)

    const reducedMotion = isReducedMotionEnabled()

    if (!hasInitializedRef.current || reducedMotion) {
      hasInitializedRef.current = true
      isTransitioningRef.current = false
      camera.position.copy(desiredPosRef.current)
      controlsRef.current?.target.copy(desiredTargetRef.current)
      controlsRef.current?.update()
      invalidate()
      return
    }

    isTransitioningRef.current = true
    invalidate()
  }, [focusPreset, focusSeq, aspect, camera, controlsRef, isTransitioningRef, invalidate])

  useFrame((_, delta) => {
    const controls = controlsRef.current

    if (!isTransitioningRef.current) {
      const floor = applySoftCameraFloor(camera.position.y, delta)
      if (floor.y !== camera.position.y) {
        camera.position.y = floor.y
        controls?.update()
        if (floor.isSettling) {
          invalidate()
        }
      }
      return
    }

    const alpha = 1 - Math.exp(-ORBIT_GLIDE_DAMPING * Math.min(delta, 0.1))

    // Interpolate in spherical coordinates around the Angel so large swings
    // (like face -> wings) orbit smoothly instead of flying straight through the head.
    if (controls) {
      currentOffsetRef.current.copy(camera.position).sub(controls.target)
      controls.target.lerp(desiredTargetRef.current, alpha)
    } else {
      currentOffsetRef.current.copy(camera.position).sub(desiredTargetRef.current)
    }

    currentSphericalRef.current.setFromVector3(currentOffsetRef.current)
    const cur = currentSphericalRef.current
    const des = desiredSphericalRef.current
    cur.radius += (des.radius - cur.radius) * alpha
    cur.phi += (des.phi - cur.phi) * alpha
    cur.theta = lerpAngleShortest(cur.theta, des.theta, alpha)
    currentOffsetRef.current.setFromSpherical(cur)

    if (controls) {
      camera.position.copy(controls.target).add(currentOffsetRef.current)
      controls.update()
    } else {
      camera.position.copy(desiredTargetRef.current).add(currentOffsetRef.current)
    }

    const floor = applySoftCameraFloor(camera.position.y, delta)
    if (floor.y !== camera.position.y) {
      camera.position.y = floor.y
      controls?.update()
    }

    const posDist = camera.position.distanceTo(desiredPosRef.current)
    const targetDist = controls ? controls.target.distanceTo(desiredTargetRef.current) : 0

    if (posDist < SETTLE_EPSILON && targetDist < SETTLE_EPSILON) {
      camera.position.copy(desiredPosRef.current)
      if (controls) {
        controls.target.copy(desiredTargetRef.current)
        controls.update()
      }
      isTransitioningRef.current = false
    } else {
      invalidate()
    }
  })

  return null
}
