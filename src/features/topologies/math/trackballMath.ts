import * as THREE from 'three'

export interface TrackballSpinDelta {
  yaw: number
  pitch: number
}

export interface TrackballSpinVelocity {
  vx: number
  vy: number
}

export interface TrackballScratch {
  worldUp: THREE.Vector3
  camRight: THREE.Vector3
  deltaQuat: THREE.Quaternion
}

/**
 * Resets a trackball quaternion, zoom ref, and optional spin refs to identity/zero.
 */
export function resetTrackballState(
  quaternion: THREE.Quaternion | undefined,
  scale: THREE.Vector3 | undefined,
  currentZoomRef: { current: number },
  zoomScaleRef?: { current: number },
  spinDeltaRef?: { current: TrackballSpinDelta },
  spinVelocityRef?: { current: TrackballSpinVelocity }
): void {
  if (quaternion && scale) {
    quaternion.identity()
    scale.setScalar(1)
  }
  currentZoomRef.current = 1.0
  if (zoomScaleRef) zoomScaleRef.current = 1.0
  if (spinDeltaRef) {
    spinDeltaRef.current.yaw = 0
    spinDeltaRef.current.pitch = 0
  }
  if (spinVelocityRef) {
    spinVelocityRef.current.vx = 0
    spinVelocityRef.current.vy = 0
  }
}

/**
 * Advances trackball rotation and pinch zoom in-place with zero per-frame allocations.
 */
export function stepTrackballGroup(
  group: { quaternion: THREE.Quaternion; scale: THREE.Vector3 },
  cameraQuaternion: THREE.Quaternion,
  delta: number,
  isExpanded: boolean,
  isPaused: boolean,
  currentZoomRef: { current: number },
  scratch: TrackballScratch,
  refs: {
    spinDeltaRef?: { current: TrackballSpinDelta }
    spinVelocityRef?: { current: TrackballSpinVelocity }
    isDraggingSpinRef?: { current: boolean }
    zoomScaleRef?: { current: number }
  }
): void {
  if (!isExpanded) {
    if (
      Math.abs(group.quaternion.x) > 0.0001 ||
      Math.abs(group.quaternion.y) > 0.0001 ||
      Math.abs(group.quaternion.z) > 0.0001
    ) {
      group.quaternion.identity()
    }
    if (Math.abs(currentZoomRef.current - 1.0) > 0.0005) {
      currentZoomRef.current = 1.0
      group.scale.setScalar(1)
    }
    return
  }

  let dYaw = 0
  let dPitch = 0
  if (refs.spinDeltaRef) {
    dYaw += refs.spinDeltaRef.current.yaw
    dPitch += refs.spinDeltaRef.current.pitch
    refs.spinDeltaRef.current.yaw = 0
    refs.spinDeltaRef.current.pitch = 0
  }

  if (refs.spinVelocityRef) {
    if (isPaused) {
      refs.spinVelocityRef.current.vx = 0
      refs.spinVelocityRef.current.vy = 0
    } else if (!refs.isDraggingSpinRef?.current) {
      dYaw += refs.spinVelocityRef.current.vx * delta
      dPitch += refs.spinVelocityRef.current.vy * delta
      const decay = Math.pow(0.92, delta * 60)
      refs.spinVelocityRef.current.vx *= decay
      refs.spinVelocityRef.current.vy *= decay
      if (Math.abs(refs.spinVelocityRef.current.vx) < 0.0005) refs.spinVelocityRef.current.vx = 0
      if (Math.abs(refs.spinVelocityRef.current.vy) < 0.0005) refs.spinVelocityRef.current.vy = 0
    }
  }

  if (Math.abs(dYaw) > 1e-6) {
    scratch.deltaQuat.setFromAxisAngle(scratch.worldUp, dYaw)
    group.quaternion.premultiply(scratch.deltaQuat)
  }

  if (Math.abs(dPitch) > 1e-6) {
    scratch.camRight.set(1, 0, 0).applyQuaternion(cameraQuaternion).normalize()
    scratch.deltaQuat.setFromAxisAngle(scratch.camRight, dPitch)
    group.quaternion.premultiply(scratch.deltaQuat)
  }

  const targetZoom = refs.zoomScaleRef ? refs.zoomScaleRef.current : 1.0
  if (Math.abs(currentZoomRef.current - targetZoom) > 0.0005) {
    currentZoomRef.current = THREE.MathUtils.damp(currentZoomRef.current, targetZoom, 18, delta)
    if (Math.abs(currentZoomRef.current - targetZoom) <= 0.0005) {
      currentZoomRef.current = targetZoom
    }
    group.scale.setScalar(currentZoomRef.current)
  }
}
