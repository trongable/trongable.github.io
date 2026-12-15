import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { SceneContainer } from '@/features/scene/SceneContainer'
import {
  stepFrame,
  runFrames,
  currentThreeState,
  clearFrameRegistry,
} from '@/testUtils/r3fTestUtils'

describe('CameraController Damped Parallax & Convergence', () => {
  beforeEach(() => {
    clearFrameRegistry()
    currentThreeState.pointer.x = 0
    currentThreeState.pointer.y = 0
    currentThreeState.camera.position.set(0, 2.55, 5.45)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lerps camera position toward target angle when mouse pointer moves', () => {
    render(
      <SceneContainer>
        <div>content</div>
      </SceneContainer>
    )

    expect(currentThreeState.camera.position.x).toBe(0)

    currentThreeState.pointer.x = 1.0
    currentThreeState.pointer.y = 1.0

    act(() => {
      runFrames(10, 0.016)
    })

    expect(currentThreeState.camera.position.x).toBeGreaterThan(0)
    expect(currentThreeState.camera.position.x).toBeLessThanOrEqual(0.35)
  })

  it('halts camera recalculations once converged within EPSILON threshold', () => {
    render(
      <SceneContainer>
        <div>content</div>
      </SceneContainer>
    )

    act(() => {
      runFrames(60, 0.016)
    })

    const settledX = currentThreeState.camera.position.x

    act(() => {
      stepFrame(0.016)
    })

    expect(currentThreeState.camera.position.x).toBe(settledX)
  })

  it('positions and lerps camera at eye level (y ~ 0, z ~ 6.0) when cameraElevation="eye-level"', () => {
    currentThreeState.camera.position.set(0, 2.55, 5.45)
    const updateMatrixSpy = vi.spyOn(currentThreeState.camera, 'updateMatrixWorld')

    render(
      <SceneContainer cameraElevation="eye-level">
        <div>content</div>
      </SceneContainer>
    )

    currentThreeState.pointer.x = 0
    currentThreeState.pointer.y = 0

    act(() => {
      runFrames(100, 0.016)
    })

    expect(currentThreeState.camera.position.y).toBeCloseTo(0, 1)
    expect(currentThreeState.camera.position.z).toBeCloseTo(6.0, 1)
    expect(updateMatrixSpy).toHaveBeenCalled()
  })

  it('positions and lerps camera at elevated angle (y ~ 2.55, z ~ 5.45) when cameraElevation="elevated"', () => {
    currentThreeState.camera.position.set(0, 0, 6.0)
    const updateMatrixSpy = vi.spyOn(currentThreeState.camera, 'updateMatrixWorld')

    render(
      <SceneContainer cameraElevation="elevated">
        <div>content</div>
      </SceneContainer>
    )

    currentThreeState.pointer.x = 0
    currentThreeState.pointer.y = 0

    act(() => {
      runFrames(100, 0.016)
    })

    expect(currentThreeState.camera.position.y).toBeCloseTo(2.55, 1)
    expect(currentThreeState.camera.position.z).toBeCloseTo(5.45, 1)
    expect(updateMatrixSpy).toHaveBeenCalled()
  })

  it('positions camera along spherical orbit from yaw, pitch, and distance when isPaused is true', () => {
    currentThreeState.camera.position.set(0, 0, 0)
    const updateMatrixSpy = vi.spyOn(currentThreeState.camera, 'updateMatrixWorld')

    render(
      <SceneContainer
        isPaused={true}
        cameraAngles={{ yaw: 90, pitch: 0, distance: 6.0 }}
      >
        <div>content</div>
      </SceneContainer>
    )

    act(() => {
      stepFrame(0.016)
    })

    expect(currentThreeState.camera.position.x).toBeCloseTo(6.0, 2)
    expect(currentThreeState.camera.position.y).toBeCloseTo(0, 2)
    expect(currentThreeState.camera.position.z).toBeCloseTo(0, 2)
    expect(updateMatrixSpy).toHaveBeenCalled()
  })

  it('positions camera at birds-eye top down angle when pitch is 85°', () => {
    render(
      <SceneContainer
        isPaused={true}
        cameraAngles={{ yaw: 0, pitch: 85, distance: 6.0 }}
      >
        <div>content</div>
      </SceneContainer>
    )

    act(() => {
      stepFrame(0.016)
    })

    expect(currentThreeState.camera.position.x).toBeCloseTo(0, 2)
    expect(currentThreeState.camera.position.y).toBeCloseTo(5.98, 1)
    expect(currentThreeState.camera.position.z).toBeCloseTo(0.52, 1)
  })
})
