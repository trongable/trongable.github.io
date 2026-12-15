/**
 * Pure 3rd-person POV orbit math, rubber-band pitch clamping, lower-third framing,
 * and velocity-follow auto-centering for `/marbles` Mayhem mode.
 */

export const POV_DEFAULT_PITCH = 0.28
export const POV_PITCH_MIN = 0.06
export const POV_PITCH_MAX = 0.72
export const POV_RUBBER_MAX_OVERSHOOT = 0.24
export const POV_CAMERA_DISTANCE = 3.3
export const POV_BULLET_TIME_SCALE = 0.06
export const POV_WHEEL_IDLE_MS = 140
export const POV_AUTO_FOLLOW_MIN_SPEED = 0.32
export const POV_MANUAL_HOLD_SECONDS = 0.9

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

/**
 * Maps a projected NDC Y coordinate (`[-1, 1]`) for the distant floor cutoff into
 * a clamped screen-height percentage from the top edge (`[12, 75]`) rounded to 0.1%.
 */
export function clampSkyHorizonPercent(ndcY: number): number {
  const raw = Math.round((0.5 - ndcY * 0.5) * 1000) / 10
  return Math.max(12, Math.min(75, raw))
}

