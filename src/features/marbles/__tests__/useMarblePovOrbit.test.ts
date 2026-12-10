import React from 'react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import * as THREE from 'three'
import { render, fireEvent, act } from '@testing-library/react'
import {
  POV_CAMERA_DISTANCE,
  POV_BULLET_TIME_SCALE,
  POV_DEFAULT_PITCH,
  POV_MANUAL_HOLD_SECONDS,
  POV_PITCH_MAX,
  POV_PITCH_MIN,
  POV_RUBBER_MAX_OVERSHOOT,
  POV_WHEEL_IDLE_MS,
  computeLowerThirdLookTarget,
  computeRubberBandPitch,
  computeTravelBehindYaw,
  stepPovAutoCenterYaw,
  unwrapShortestAngle,
} from '@/features/marbles/math/marblePovMath'
import { useMarblePovOrbit } from '@/features/marbles/hooks/useMarblePovOrbit'

describe('useMarblePovOrbit math helpers & touchpad panning', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('positions camera at distance 3.3 (~half apparent marble size) and computes behind-travel yaw', () => {
    expect(POV_CAMERA_DISTANCE).toBe(3.3)

    // Traveling South (+Z) -> camera sits behind at -Z (yaw = PI)
    expect(Math.abs(computeTravelBehindYaw(0, 5, 0))).toBeCloseTo(Math.PI, 5)
    // Traveling North (-Z) -> camera sits behind at +Z (yaw = 0)
    expect(computeTravelBehindYaw(0, -5, 1.2)).toBeCloseTo(0, 5)
    // Traveling East (+X) -> camera sits behind at -X (yaw = -PI/2)
    expect(computeTravelBehindYaw(4, 0, 0)).toBeCloseTo(-Math.PI / 2, 5)
    // Traveling West (-X) -> camera sits behind at +X (yaw = +PI/2)
    expect(computeTravelBehindYaw(-4, 0, 0)).toBeCloseTo(Math.PI / 2, 5)
    // Nearly stationary -> keeps fallback yaw
    expect(computeTravelBehindYaw(0.02, -0.02, 1.37)).toBeCloseTo(1.37, 5)
  })

  it('applies linear pitch inside bounds and asymptotic rubber-band resistance beyond edges', () => {
    expect(computeRubberBandPitch(0.35)).toBeCloseTo(0.35, 6)
    expect(computeRubberBandPitch(POV_PITCH_MIN)).toBeCloseTo(POV_PITCH_MIN, 6)
    expect(computeRubberBandPitch(POV_PITCH_MAX)).toBeCloseTo(POV_PITCH_MAX, 6)

    const slightOver = computeRubberBandPitch(POV_PITCH_MAX + 0.2)
    expect(slightOver).toBeGreaterThan(POV_PITCH_MAX)
    expect(slightOver).toBeLessThan(POV_PITCH_MAX + 0.2)

    const hugeOver = computeRubberBandPitch(POV_PITCH_MAX + 10)
    expect(hugeOver).toBeLessThan(POV_PITCH_MAX + POV_RUBBER_MAX_OVERSHOOT)

    const slightUnder = computeRubberBandPitch(POV_PITCH_MIN - 0.2)
    expect(slightUnder).toBeLessThan(POV_PITCH_MIN)
    expect(slightUnder).toBeGreaterThan(POV_PITCH_MIN - 0.2)

    const hugeUnder = computeRubberBandPitch(POV_PITCH_MIN - 10)
    expect(hugeUnder).toBeGreaterThan(POV_PITCH_MIN - POV_RUBBER_MAX_OVERSHOOT)
  })

  it('unwraps target angles across the +/-PI wrap boundary along the shortest arc', () => {
    const wrapped = unwrapShortestAngle(Math.PI * 0.9, -Math.PI * 0.9)
    expect(wrapped).toBeCloseTo(Math.PI * 1.1, 5)
    expect(Math.abs(wrapped - Math.PI * 0.9)).toBeLessThanOrEqual(Math.PI + 1e-6)
  })

  it('pans targetYaw and targetRawPitch on two-finger touchpad wheel gestures and clears isWheelPanning on idle', () => {
    vi.useFakeTimers()
    let latestOrbit: ReturnType<typeof useMarblePovOrbit>['orbitRef'] | null = null

    const Harness: React.FC = () => {
      const ref = React.useRef<HTMLDivElement>(null)
      const { orbitRef } = useMarblePovOrbit({ containerRef: ref, isActive: true })
      latestOrbit = orbitRef
      return React.createElement('div', { ref, 'data-testid': 'pov-orbit-surface' })
    }

    const { getByTestId } = render(React.createElement(Harness))
    const surface = getByTestId('pov-orbit-surface')
    const initialYaw = latestOrbit!.current.targetYaw
    const initialPitch = latestOrbit!.current.targetRawPitch

    fireEvent.wheel(surface, { deltaX: 120, deltaY: -80 })
    expect(latestOrbit!.current.targetYaw).toBeGreaterThan(initialYaw)
    expect(latestOrbit!.current.targetRawPitch).toBeGreaterThan(initialPitch)
    expect(latestOrbit!.current.isWheelPanning).toBe(true)

    act(() => {
      vi.advanceTimersByTime(POV_WHEEL_IDLE_MS + 10)
    })
    expect(latestOrbit!.current.isWheelPanning).toBe(false)
  })

  it('projects the marble center onto the lower 33% line (y_ndc = -1/3) across yaw and pitch angles', () => {
    const fov = 46
    const cam = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 60)
    const marbleFocus = new THREE.Vector3(1.2, -1.4, -2.5)
    const lookTarget = new THREE.Vector3()

    for (const [yaw, pitch] of [
      [0, 0.28],
      [1.4, 0.12],
      [-2.3, 0.65],
    ]) {
      cam.position.set(
        marbleFocus.x + POV_CAMERA_DISTANCE * Math.cos(pitch) * Math.sin(yaw),
        marbleFocus.y + POV_CAMERA_DISTANCE * Math.sin(pitch),
        marbleFocus.z + POV_CAMERA_DISTANCE * Math.cos(pitch) * Math.cos(yaw)
      )
      computeLowerThirdLookTarget(marbleFocus, cam.position, fov, lookTarget)
      cam.lookAt(lookTarget)
      cam.updateMatrixWorld()

      const projected = marbleFocus.clone().project(cam)
      expect(projected.x).toBeCloseTo(0, 4)
      expect(projected.y).toBeCloseTo(-1 / 3, 4)
    }
  })

  it('uses slower 0.06x bullet time and continuously follows velocity with Halo-style post-drag auto-centering', () => {
    expect(POV_BULLET_TIME_SCALE).toBe(0.06)

    const orbit = {
      yaw: 0,
      targetYaw: 0,
      rawPitch: POV_DEFAULT_PITCH,
      targetRawPitch: POV_DEFAULT_PITCH,
      isDragging: false,
      isWheelPanning: false,
      hasManualOffset: false,
      manualIdleSeconds: 0,
    }

    // Moving East (+X) -> targetYaw should swing smoothly toward -PI/2
    for (let i = 0; i < 40; i++) {
      stepPovAutoCenterYaw(orbit, 6, 0, 1 / 60, false)
    }
    expect(orbit.targetYaw).toBeLessThan(-0.9)
    expect(orbit.targetYaw).toBeGreaterThan(-Math.PI / 2 - 0.05)

    // User manually drags away -> camera holds offset while dragging and during grace window
    orbit.isDragging = true
    orbit.targetYaw = 1.2
    orbit.hasManualOffset = true
    stepPovAutoCenterYaw(orbit, 6, 0, 0.5, false)
    expect(orbit.targetYaw).toBe(1.2)

    orbit.isDragging = false
    stepPovAutoCenterYaw(orbit, 6, 0, POV_MANUAL_HOLD_SECONDS * 0.5, false)
    expect(orbit.targetYaw).toBe(1.2)

    // Past hold window while marble moves -> slowly pulls back toward -PI/2 (Halo auto look centering)
    const afterHoldSteps = 90
    for (let i = 0; i < afterHoldSteps; i++) {
      stepPovAutoCenterYaw(orbit, 6, 0, 1 / 60, false)
    }
    expect(orbit.targetYaw).toBeLessThan(1.2)
    expect(orbit.targetYaw).toBeGreaterThan(-Math.PI / 2)

    // Continuing to move eventually re-centers back behind velocity and clears manual offset
    for (let i = 0; i < 360; i++) {
      stepPovAutoCenterYaw(orbit, 6, 0, 1 / 60, false)
    }
    expect(orbit.targetYaw).toBeCloseTo(-Math.PI / 2, 1)
    expect(orbit.hasManualOffset).toBe(false)
  })
})
