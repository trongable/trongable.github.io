import { useEffect, useRef } from 'react'

export interface MarbleTiltState {
  accelX: number
  accelZ: number
  shakeImpulseY: number
}

interface DeviceOrientationConstructorWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

const DEG_TO_RAD = Math.PI / 180
const ORIENTATION_SMOOTHING = 0.25

function applyDeadzone(deg: number, deadzoneDeg: number): number {
  if (Math.abs(deg) <= deadzoneDeg) return 0
  return deg - Math.sign(deg) * deadzoneDeg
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
        const effectiveGamma = applyDeadzone(event.gamma, 8)
        const gammaRad = Math.max(-55, Math.min(55, effectiveGamma)) * DEG_TO_RAD
        const targetX = Math.sin(gammaRad) * 9.8
        const nextX =
          tiltRef.current.accelX + (targetX - tiltRef.current.accelX) * ORIENTATION_SMOOTHING
        tiltRef.current.accelX = Math.abs(nextX) < 0.25 ? 0 : nextX
      }

      if (typeof event.beta === 'number') {
        if (baseBetaRef.current === null) {
          baseBetaRef.current = Math.max(0, Math.min(60, event.beta))
        }
        const deltaBeta = applyDeadzone(event.beta - baseBetaRef.current, 9)
        const betaRad = Math.max(-50, Math.min(50, deltaBeta)) * DEG_TO_RAD
        const targetZ = Math.sin(betaRad) * 9.8
        const nextZ =
          tiltRef.current.accelZ + (targetZ - tiltRef.current.accelZ) * ORIENTATION_SMOOTHING
        tiltRef.current.accelZ = Math.abs(nextZ) < 0.25 ? 0 : nextZ
      }
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.acceleration
      if (!acc) return
      const ax = acc.x ?? 0
      const ay = acc.y ?? 0
      const az = acc.z ?? 0
      const mag = Math.hypot(ax, ay, az)
      if (mag > 18) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        if (now - lastShakeAtRef.current > 240) {
          lastShakeAtRef.current = now
          tiltRef.current.shakeImpulseY = Math.min(3.5, (mag - 16) * 0.24)
        }
      }
    }

    const attachListeners = () => {
      if (listenersAttached) return
      listenersAttached = true
      window.addEventListener('deviceorientation', handleOrientation)
      window.addEventListener('devicemotion', handleMotion)
    }

    const orientationCtor = (
      window as unknown as {
        DeviceOrientationEvent?: DeviceOrientationConstructorWithPermission
      }
    ).DeviceOrientationEvent
    const motionCtor = (
      window as unknown as {
        DeviceMotionEvent?: DeviceOrientationConstructorWithPermission
      }
    ).DeviceMotionEvent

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
