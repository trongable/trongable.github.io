import { useEffect, useRef } from 'react'

export const POV_DEFAULT_PITCH = 0.28
export const POV_PITCH_MIN = 0.06
export const POV_PITCH_MAX = 0.72
export const POV_RUBBER_MAX_OVERSHOOT = 0.24
export const POV_CAMERA_DISTANCE = 3.3
export const POV_BULLET_TIME_SCALE = 0.06
export const POV_WHEEL_IDLE_MS = 140
export const POV_AUTO_FOLLOW_MIN_SPEED = 0.32
export const POV_MANUAL_HOLD_SECONDS = 0.9

/**
 * Applies smooth asymptotic rubber-band resistance outside `[POV_PITCH_MIN, POV_PITCH_MAX]`.
 */
export function computeRubberBandPitch(rawPitch: number): number {
  if (rawPitch < POV_PITCH_MIN) {
    const over = POV_PITCH_MIN - rawPitch
    return (
      POV_PITCH_MIN - (over * POV_RUBBER_MAX_OVERSHOOT) / (over + POV_RUBBER_MAX_OVERSHOOT)
    )
  }
  if (rawPitch > POV_PITCH_MAX) {
    const over = rawPitch - POV_PITCH_MAX
    return (
      POV_PITCH_MAX + (over * POV_RUBBER_MAX_OVERSHOOT) / (over + POV_RUBBER_MAX_OVERSHOOT)
    )
  }
  return rawPitch
}

/** Clamps a vertical pitch angle strictly inside `[POV_PITCH_MIN, POV_PITCH_MAX]`. */
export function clampPovPitch(pitch: number): number {
  return Math.max(POV_PITCH_MIN, Math.min(POV_PITCH_MAX, pitch))
}

/**
 * Computes the horizontal orbit yaw placing the camera behind the marble relative
 * to its horizontal travel velocity `(vx, vz)`, falling back when nearly stationary.
 */
export function computeTravelBehindYaw(vx: number, vz: number, fallbackYaw: number): number {
  const horizSpeed = Math.hypot(vx, vz)
  if (horizSpeed <= 0.08) {
    return fallbackYaw
  }
  return Math.atan2(-vx, -vz)
}

/**
 * Wraps `targetAngle` by multiples of `2π` so it lies along the shortest angular arc
 * from `currentAngle`.
 */
export function unwrapShortestAngle(currentAngle: number, targetAngle: number): number {
  const twoPi = Math.PI * 2
  let delta = (targetAngle - currentAngle) % twoPi
  if (delta > Math.PI) delta -= twoPi
  if (delta < -Math.PI) delta += twoPi
  return currentAngle + delta
}

/**
 * Offsets `out` above `marbleFocus` along the camera's local up vector so the marble
 * projects onto the lower 33% horizontal line (`y_ndc = -1/3`) at the given `fovDeg`.
 * Mutates `out` in place (zero allocations).
 */
export function computeLowerThirdLookTarget(
  marbleFocus: { x: number; y: number; z: number },
  cameraPos: { x: number; y: number; z: number },
  fovDeg: number,
  out: { x: number; y: number; z: number },
  weight = 1
): void {
  const fx = marbleFocus.x - cameraPos.x
  const fy = marbleFocus.y - cameraPos.y
  const fz = marbleFocus.z - cameraPos.z
  const dist = Math.hypot(fx, fy, fz)
  if (dist <= 1e-6 || weight <= 0) {
    out.x = marbleFocus.x
    out.y = marbleFocus.y
    out.z = marbleFocus.z
    return
  }

  const invDist = 1 / dist
  const fxn = fx * invDist
  const fyn = fy * invDist
  const fzn = fz * invDist

  // right = normalize(forward x worldUp(0, 1, 0))
  let rx = -fzn
  let rz = fxn
  const rLen = Math.hypot(rx, rz)
  if (rLen > 1e-6) {
    rx /= rLen
    rz /= rLen
  } else {
    rx = 1
    rz = 0
  }

  // camera local up = right x forward (unit length since right _|_ forward)
  const ux = -rz * fyn
  const uy = rz * fxn - rx * fzn
  const uz = rx * fyn

  const halfFovRad = (fovDeg * Math.PI) / 360
  const shift = dist * (1 / 3) * Math.tan(halfFovRad) * weight

  out.x = marbleFocus.x + ux * shift
  out.y = marbleFocus.y + uy * shift
  out.z = marbleFocus.z + uz * shift
}

export interface MarblePovOrbitState {
  yaw: number
  targetYaw: number
  rawPitch: number
  targetRawPitch: number
  isDragging: boolean
  isWheelPanning: boolean
  hasManualOffset: boolean
  manualIdleSeconds: number
}

/**
 * Updates `orbit.targetYaw` (and gently `orbit.targetRawPitch`) to stay behind a moving
 * marble's horizontal velocity `(vx, vz)`, pausing during manual drag/pan and slowly
 * Halo-centering back behind the travel vector after manual input stops.
 */
export function stepPovAutoCenterYaw(
  orbit: MarblePovOrbitState,
  vx: number,
  vz: number,
  dt: number,
  isBulletTime: boolean = false
): void {
  if (dt <= 0) return
  if (orbit.isDragging || orbit.isWheelPanning) {
    orbit.manualIdleSeconds = 0
    return
  }

  const horizSpeed = Math.hypot(vx, vz)
  if (horizSpeed <= POV_AUTO_FOLLOW_MIN_SPEED) return

  const behindYaw = computeTravelBehindYaw(vx, vz, orbit.targetYaw)
  const desiredYaw = unwrapShortestAngle(orbit.targetYaw, behindYaw)
  const yawDiff = desiredYaw - orbit.targetYaw
  const timeScale = isBulletTime ? 0.5 : 1.0

  if (orbit.hasManualOffset) {
    orbit.manualIdleSeconds += dt
    if (orbit.manualIdleSeconds < POV_MANUAL_HOLD_SECONDS) {
      return
    }
    // Halo-style auto look centering: slowly pull back behind travel direction as marble moves
    const speedFactor = Math.min(1.8, Math.max(0.45, horizSpeed / 4.5))
    const recenterRate = 0.85 * speedFactor * timeScale
    const yawAlpha = 1 - Math.exp(-recenterRate * dt)
    orbit.targetYaw += yawDiff * yawAlpha

    const pitchAlpha = 1 - Math.exp(-0.35 * speedFactor * timeScale * dt)
    orbit.targetRawPitch += (POV_DEFAULT_PITCH - orbit.targetRawPitch) * pitchAlpha

    if (Math.abs(desiredYaw - orbit.targetYaw) < 0.05) {
      orbit.hasManualOffset = false
      orbit.manualIdleSeconds = 0
    }
    return
  }

  const followRate = 3.8 * timeScale
  const followAlpha = 1 - Math.exp(-followRate * dt)
  orbit.targetYaw += yawDiff * followAlpha
}

export interface UseMarblePovOrbitOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  isActive: boolean
  isPaused?: boolean
  onExitPov?: () => void
}

/**
 * Coordinates 360° horizontal orbit panning, two-finger touchpad wheel panning,
 * and rubber-banded vertical panning when in 3rd-person marble POV during Mayhem mode.
 */
export function useMarblePovOrbit({
  containerRef,
  isActive,
  isPaused = false,
  onExitPov,
}: UseMarblePovOrbitOptions) {
  const orbitRef = useRef<MarblePovOrbitState>({
    yaw: 0,
    targetYaw: 0,
    rawPitch: POV_DEFAULT_PITCH,
    targetRawPitch: POV_DEFAULT_PITCH,
    isDragging: false,
    isWheelPanning: false,
    hasManualOffset: false,
    manualIdleSeconds: 0,
  })
  const wasOrbitDragRef = useRef(false)

  const isActiveRef = useRef(isActive)
  const isPausedRef = useRef(isPaused)
  const onExitPovRef = useRef(onExitPov)
  isActiveRef.current = isActive
  isPausedRef.current = isPaused
  onExitPovRef.current = onExitPov

  useEffect(() => {
    if (!isActive) {
      orbitRef.current.isDragging = false
      orbitRef.current.isWheelPanning = false
      orbitRef.current.hasManualOffset = false
      orbitRef.current.manualIdleSeconds = 0
      orbitRef.current.rawPitch = POV_DEFAULT_PITCH
      orbitRef.current.targetRawPitch = POV_DEFAULT_PITCH
      wasOrbitDragRef.current = false
    }
  }, [isActive])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let activePointerId: number | null = null
    let pointerCount = 0
    let startX = 0
    let startY = 0
    let lastX = 0
    let lastY = 0
    let movedPastThreshold = false
    let clearDragTimer: ReturnType<typeof setTimeout> | null = null
    let wheelIdleTimer: ReturnType<typeof setTimeout> | null = null

    const handlePointerDown = (e: PointerEvent) => {
      if (!isActiveRef.current || isPausedRef.current) return
      if (e.pointerType === 'mouse' && e.button !== 0) return

      pointerCount += 1
      if (pointerCount >= 2) {
        activePointerId = null
        orbitRef.current.isDragging = false
        return
      }

      if (clearDragTimer !== null) {
        clearTimeout(clearDragTimer)
        clearDragTimer = null
      }

      activePointerId = e.pointerId ?? 0
      startX = e.clientX
      startY = e.clientY
      lastX = e.clientX
      lastY = e.clientY
      movedPastThreshold = false
      wasOrbitDragRef.current = false
    }

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isActiveRef.current || isPausedRef.current) return
      const pid = e.pointerId ?? 0
      if (activePointerId === null || activePointerId !== pid) return

      if (!movedPastThreshold) {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY)
        if (dist < 6) return
        movedPastThreshold = true
        orbitRef.current.isDragging = true
        wasOrbitDragRef.current = true
      }

      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY

      orbitRef.current.targetYaw -= dx * 0.0075
      orbitRef.current.targetRawPitch += dy * 0.0055
      orbitRef.current.hasManualOffset = true
      orbitRef.current.manualIdleSeconds = 0
    }

    const handleWindowPointerUp = (e: PointerEvent) => {
      pointerCount = Math.max(0, pointerCount - 1)
      const pid = e.pointerId ?? 0
      if (activePointerId === null || activePointerId !== pid) return

      activePointerId = null
      orbitRef.current.isDragging = false

      if (movedPastThreshold) {
        clearDragTimer = setTimeout(() => {
          wasOrbitDragRef.current = false
          clearDragTimer = null
        }, 0)
      }
      movedPastThreshold = false
    }

    const handleWheel = (e: WheelEvent) => {
      if (!isActiveRef.current || isPausedRef.current) return
      if (e.ctrlKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('[data-testid="geometry-tuner"]')) return

      e.preventDefault()

      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800
      const mult = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh : 1
      const dx = e.deltaX * mult
      const dy = e.deltaY * mult

      orbitRef.current.targetYaw += dx * 0.0045
      orbitRef.current.targetRawPitch -= dy * 0.0038
      orbitRef.current.isWheelPanning = true
      orbitRef.current.hasManualOffset = true
      orbitRef.current.manualIdleSeconds = 0

      if (wheelIdleTimer !== null) {
        clearTimeout(wheelIdleTimer)
      }
      wheelIdleTimer = setTimeout(() => {
        wheelIdleTimer = null
        orbitRef.current.isWheelPanning = false
      }, POV_WHEEL_IDLE_MS)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isActiveRef.current) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onExitPovRef.current?.()
      }
    }

    container.addEventListener('pointerdown', handlePointerDown)
    container.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('pointermove', handleWindowPointerMove)
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', handleWindowPointerUp)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown)
      container.removeEventListener('wheel', handleWheel)
      window.removeEventListener('pointermove', handleWindowPointerMove)
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', handleWindowPointerUp)
      window.removeEventListener('keydown', handleKeyDown)
      if (clearDragTimer !== null) clearTimeout(clearDragTimer)
      if (wheelIdleTimer !== null) clearTimeout(wheelIdleTimer)
    }
  }, [containerRef])

  return { orbitRef, wasOrbitDragRef }
}
