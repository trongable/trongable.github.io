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
} from '@/features/angel/data/angelStudioMath'

const SETTLE_EPSILON = 0.005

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

    const alpha = 1 - Math.exp(-8 * Math.min(delta, 0.1))

    camera.position.lerp(desiredPosRef.current, alpha)
    if (controls) {
      controls.target.lerp(desiredTargetRef.current, alpha)
      controls.update()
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
