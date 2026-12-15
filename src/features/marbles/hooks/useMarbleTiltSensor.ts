import { useEffect, useRef } from 'react'
import {
  clampTiltBaseBeta,
  computeShakeImpulseY,
  computeTiltAccelX,
  computeTiltAccelZ,
} from '@/features/marbles/math/marbleTiltMath'

export interface MarbleTiltState {
  accelX: number
  accelZ: number
  shakeImpulseY: number
}

interface DeviceOrientationConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

interface WindowWithMotionPermissions extends Window {
  DeviceOrientationEvent?: DeviceOrientationConstructorWithPermission
  DeviceMotionEvent?: DeviceOrientationConstructorWithPermission
}

/**
 * Tracks mobile accelerometer & gyroscope (`deviceorientation` + `devicemotion`)
 * into a pre-allocated ref for zero-allocation marble physics updates.
 * Smooths orientation readings and filters sensor micro-jitter so resting phones
 * do not cause marbles to skip spontaneously.
 */
export function useMarbleTiltSensor(enabled: boolean = true) {
  const tiltRef = useRef<MarbleTiltState>({
    accelX: 0,
    accelZ: 0,
    shakeImpulseY: 0,
  })
  const baseBetaRef = useRef<number | null>(null)
  const lastShakeAtRef = useRef<number>(-1000)

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      tiltRef.current.accelX = 0
      tiltRef.current.accelZ = 0
      tiltRef.current.shakeImpulseY = 0
      return
    }

    let listenersAttached = false

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (typeof event.gamma === 'number') {
        tiltRef.current.accelX = computeTiltAccelX(event.gamma, tiltRef.current.accelX)
      }

      if (typeof event.beta === 'number') {
        if (baseBetaRef.current === null) {
          baseBetaRef.current = clampTiltBaseBeta(event.beta)
        }
        tiltRef.current.accelZ = computeTiltAccelZ(
          event.beta,
          baseBetaRef.current,
          tiltRef.current.accelZ
        )
      }
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.acceleration
      if (!acc) return
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0)
      const impulse = computeShakeImpulseY(mag)
      if (impulse > 0) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        if (now - lastShakeAtRef.current > 240) {
          lastShakeAtRef.current = now
          tiltRef.current.shakeImpulseY = impulse
        }
      }
    }

    const attachListeners = () => {
      if (listenersAttached) return
      listenersAttached = true
      window.addEventListener('deviceorientation', handleOrientation)
      window.addEventListener('devicemotion', handleMotion)
    }

    const motionWin = window as WindowWithMotionPermissions
    const orientationCtor = motionWin.DeviceOrientationEvent
    const motionCtor = motionWin.DeviceMotionEvent

    const needsPermission =
      typeof orientationCtor?.requestPermission === 'function' ||
      typeof motionCtor?.requestPermission === 'function'

    const handleFirstGesture = async () => {
      try {
        const oriPerm =
          typeof orientationCtor?.requestPermission === 'function'
            ? await orientationCtor.requestPermission()
            : 'granted'
        const motPerm =
          typeof motionCtor?.requestPermission === 'function'
            ? await motionCtor.requestPermission()
            : 'granted'
        if (oriPerm === 'granted' || motPerm === 'granted') {
          attachListeners()
        }
      } catch {
        // Permission dismissed or unavailable
      }
    }

    if (needsPermission) {
      window.addEventListener('pointerdown', handleFirstGesture, { once: true })
    } else {
      attachListeners()
    }

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture)
      if (listenersAttached) {
        window.removeEventListener('deviceorientation', handleOrientation)
        window.removeEventListener('devicemotion', handleMotion)
      }
      tiltRef.current.accelX = 0
      tiltRef.current.accelZ = 0
      tiltRef.current.shakeImpulseY = 0
    }
  }, [enabled])

  return tiltRef
}
