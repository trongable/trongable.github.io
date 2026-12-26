import React, { useCallback, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { MutablePovTelemetry as MarblePovTelemetry } from '@/features/marbles/math/marbleGlitchMath'
import { MARBLE_FLOOR_Y } from '@/features/marbles/math/marblePhysics'
import {
  MarblePovOrbitState,
  POV_CAMERA_DISTANCE,
  POV_DEFAULT_PITCH,
  clampPovPitch,
  clampSkyHorizonPercent,
  computeLowerThirdLookTarget,
  computeRubberBandPitch,
  computeTravelBehindYaw,
  stepPovAutoCenterYaw,
  unwrapShortestAngle,
} from '@/features/marbles/math/marblePovMath'
import {
  MARBLES_CAMERA_FOV,
  MARBLES_NORMAL_CAM_COORDS,
} from '@/features/marbles/math/marblesViewportMath'

export const NORMAL_CAM_POS = new THREE.Vector3(...MARBLES_NORMAL_CAM_COORDS)
export const NORMAL_LOOK_AT = new THREE.Vector3(0, -0.7, -0.6)
export const ARENA_LOOK_AT = new THREE.Vector3(0, -1.65, -2.3)

export interface MarblesCameraRigProps {
  isArenaZoomed: boolean
  isSkateparkActive: boolean
  isPaused: boolean
  aspect: number
  focusedMarbleIndex: number | null
  isBulletTime: boolean
  povTelemetryRef: React.RefObject<MarblePovTelemetry>
  orbitRef: React.RefObject<MarblePovOrbitState>
  onSkyHorizonChange?: (percentFromTop: number) => void
}

/**
 * Zero-allocation `useFrame` camera rig for `/marbles`: manages smooth transitions
 * between resting cascade framing, zoomed skatepark overview, and 3rd-person marble POV orbit.
 */
export const MarblesCameraRig: React.FC<MarblesCameraRigProps> = ({
  isArenaZoomed,
  isSkateparkActive,
  isPaused,
  aspect,
  focusedMarbleIndex,
  isBulletTime,
  povTelemetryRef,
  orbitRef,
  onSkyHorizonChange,
}) => {
  const { camera } = useThree()
  const lookAtRef = useRef(new THREE.Vector3(0, -0.7, -0.6))
  const targetPosRef = useRef(new THREE.Vector3(0, 0.9, 8.4))
  const horizonProbeRef = useRef(new THREE.Vector3())
  const lastHorizonPctRef = useRef<number>(-1)
  const delayRef = useRef(0)
  const prevZoomedRef = useRef(isArenaZoomed)
  const prevFocusedRef = useRef<number | null>(null)
  const povLagOffsetRef = useRef(new THREE.Vector3())
  const povDistanceRef = useRef(POV_CAMERA_DISTANCE)
  const povTargetFocusRef = useRef(new THREE.Vector3())
  const povMarbleFocusRef = useRef(new THREE.Vector3())
  const povLowerThirdWeightRef = useRef(0)
  const onSkyHorizonChangeRef = useRef(onSkyHorizonChange)
  onSkyHorizonChangeRef.current = onSkyHorizonChange

  const reportSkyHorizon = useCallback(() => {
    const notify = onSkyHorizonChangeRef.current
    if (!notify) return
    const skyCutoffZ = isSkateparkActive ? -28 : -14
    horizonProbeRef.current.set(0, MARBLE_FLOOR_Y, skyCutoffZ)
    horizonProbeRef.current.project(camera)
    const pct = clampSkyHorizonPercent(horizonProbeRef.current.y)
    if (Math.abs(pct - lastHorizonPctRef.current) >= 0.5) {
      lastHorizonPctRef.current = pct
      notify(pct)
    }
  }, [camera, isSkateparkActive])

  useEffect(() => {
    camera.lookAt(lookAtRef.current)
    camera.updateMatrixWorld?.()
    reportSkyHorizon()
  }, [camera, aspect, isArenaZoomed, reportSkyHorizon])

  useFrame((_, delta) => {
    if (isPaused) return
    const dt = Math.min(delta, 0.05)

    if (focusedMarbleIndex !== null) {
      const telemetry = povTelemetryRef.current
      const orbit = orbitRef.current
      if (telemetry && orbit) {
        const focusTargetY = telemetry.y + telemetry.radius * 0.35
        povTargetFocusRef.current.set(telemetry.x, focusTargetY, telemetry.z)

        if (prevFocusedRef.current !== focusedMarbleIndex) {
          const dxCam = camera.position.x - telemetry.x
          const dzCam = camera.position.z - telemetry.z
          const dyCam = camera.position.y - focusTargetY
          const fallbackYaw = Math.atan2(dxCam, dzCam)
          const desiredYaw = computeTravelBehindYaw(telemetry.vx, telemetry.vz, fallbackYaw)

          if (prevFocusedRef.current === null) {
            const horizDist = Math.hypot(dxCam, dzCam)
            orbit.yaw = fallbackYaw
            orbit.rawPitch = clampPovPitch(Math.atan2(dyCam, Math.max(0.1, horizDist)))
            povDistanceRef.current = Math.max(
              POV_CAMERA_DISTANCE,
              Math.hypot(dxCam, dyCam, dzCam)
            )
            povLowerThirdWeightRef.current = 0
          } else {
            povLowerThirdWeightRef.current = 1
          }
          orbit.targetYaw = unwrapShortestAngle(orbit.yaw, desiredYaw)
          orbit.targetRawPitch = POV_DEFAULT_PITCH
          orbit.hasManualOffset = false
          orbit.manualIdleSeconds = 0
          povLagOffsetRef.current.copy(lookAtRef.current).sub(povTargetFocusRef.current)
          prevFocusedRef.current = focusedMarbleIndex
        }

        stepPovAutoCenterYaw(orbit, telemetry.vx, telemetry.vz, dt, isBulletTime)

        // Smoothly damp focus lag to zero for zero tracking lag on fast marbles
        povLagOffsetRef.current.x = THREE.MathUtils.damp(povLagOffsetRef.current.x, 0, 7.5, dt)
        povLagOffsetRef.current.y = THREE.MathUtils.damp(povLagOffsetRef.current.y, 0, 7.5, dt)
        povLagOffsetRef.current.z = THREE.MathUtils.damp(povLagOffsetRef.current.z, 0, 7.5, dt)
        povDistanceRef.current = THREE.MathUtils.damp(
          povDistanceRef.current,
          POV_CAMERA_DISTANCE,
          6.5,
          dt
        )
        povLowerThirdWeightRef.current = THREE.MathUtils.damp(
          povLowerThirdWeightRef.current,
          1,
          7.5,
          dt
        )

        const isActivelyPanning = orbit.isDragging || orbit.isWheelPanning
        if (!isActivelyPanning) {
          const clampedTarget = clampPovPitch(orbit.targetRawPitch)
          orbit.targetRawPitch = THREE.MathUtils.damp(
            orbit.targetRawPitch,
            clampedTarget,
            14,
            dt
          )
        }

        orbit.yaw = THREE.MathUtils.damp(orbit.yaw, orbit.targetYaw, isActivelyPanning ? 26 : 8, dt)
        orbit.rawPitch = THREE.MathUtils.damp(
          orbit.rawPitch,
          orbit.targetRawPitch,
          isActivelyPanning ? 26 : 10,
          dt
        )

        const effectivePitch = computeRubberBandPitch(orbit.rawPitch)
        const cosP = Math.cos(effectivePitch)
        const sinP = Math.sin(effectivePitch)
        const dist = povDistanceRef.current

        povMarbleFocusRef.current.copy(povTargetFocusRef.current).add(povLagOffsetRef.current)
        camera.position.set(
          povMarbleFocusRef.current.x + dist * cosP * Math.sin(orbit.yaw),
          Math.max(MARBLE_FLOOR_Y + 0.22, povMarbleFocusRef.current.y + dist * sinP),
          povMarbleFocusRef.current.z + dist * cosP * Math.cos(orbit.yaw)
        )
        const activeFov = (camera as THREE.PerspectiveCamera).fov ?? MARBLES_CAMERA_FOV
        computeLowerThirdLookTarget(
          povMarbleFocusRef.current,
          camera.position,
          activeFov,
          lookAtRef.current,
          povLowerThirdWeightRef.current
        )
        camera.lookAt(lookAtRef.current)
        camera.updateMatrixWorld?.()
        reportSkyHorizon()
      }
      return
    }

    prevFocusedRef.current = null

    if (isArenaZoomed !== prevZoomedRef.current) {
      delayRef.current = isArenaZoomed ? 0.12 : 0
      prevZoomedRef.current = isArenaZoomed
    }

    if (delayRef.current > 0) {
      delayRef.current = Math.max(0, delayRef.current - dt)
      return
    }

    if (isArenaZoomed) {
      const portraitExtra = aspect < 1 ? (1 - aspect) * 6.8 : 0
      targetPosRef.current.set(0, 14.0 + portraitExtra * 1.1, 33.5 + portraitExtra * 1.9)
    } else {
      targetPosRef.current.copy(NORMAL_CAM_POS)
    }

    const targetLook = isArenaZoomed ? ARENA_LOOK_AT : NORMAL_LOOK_AT
    const dampSpeed = isArenaZoomed ? 4.2 : 5.4

    const posDelta =
      Math.abs(camera.position.x - targetPosRef.current.x) +
      Math.abs(camera.position.y - targetPosRef.current.y) +
      Math.abs(camera.position.z - targetPosRef.current.z)
    const lookDelta =
      Math.abs(lookAtRef.current.x - targetLook.x) +
      Math.abs(lookAtRef.current.y - targetLook.y) +
      Math.abs(lookAtRef.current.z - targetLook.z)

    if (posDelta < 0.0002 && lookDelta < 0.0002) {
      return
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPosRef.current.x, dampSpeed, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPosRef.current.y, dampSpeed, dt)
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPosRef.current.z, dampSpeed, dt)

    lookAtRef.current.x = THREE.MathUtils.damp(lookAtRef.current.x, targetLook.x, dampSpeed, dt)
    lookAtRef.current.y = THREE.MathUtils.damp(lookAtRef.current.y, targetLook.y, dampSpeed, dt)
    lookAtRef.current.z = THREE.MathUtils.damp(lookAtRef.current.z, targetLook.z, dampSpeed, dt)

    camera.lookAt(lookAtRef.current)
    camera.updateMatrixWorld?.()
    reportSkyHorizon()
  })

  return null
}
