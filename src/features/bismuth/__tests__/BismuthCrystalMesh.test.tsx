import { describe, it, expect, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import * as THREE from 'three'
import { BismuthCrystalMesh } from '@/features/bismuth/scene/BismuthCrystalMesh'
import { DEFAULT_BISMUTH_PARAMS } from '@/features/bismuth/data/bismuthConfig'
import { BISMUTH_FRAGMENT_SHADER, BISMUTH_VERTEX_SHADER } from '@/features/bismuth/shaders/bismuthIridescenceShader'
import { runFrames } from '@/testUtils/r3fTestUtils'

describe('BismuthCrystalMesh & Thin-Film Shader', () => {
  it('defines Snell law thin-film interference and camera-backed light uniforms in GLSL', () => {
    expect(BISMUTH_VERTEX_SHADER).toContain('aGrowthBirth')
    expect(BISMUTH_VERTEX_SHADER).toContain('aGrowthCenter')
    expect(BISMUTH_FRAGMENT_SHADER).toContain('uLightPos')
    expect(BISMUTH_FRAGMENT_SHADER).toContain('uCameraPos')
    expect(BISMUTH_FRAGMENT_SHADER).toContain('cosThetaT')
    expect(BISMUTH_FRAGMENT_SHADER).toContain('uGoldSilverBalance')
  })

  it('advances growth progress, tracks behind-camera light in useFrame, and disposes geometry/material on unmount', () => {
    const geomDisposeSpy = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose')
    const matDisposeSpy = vi.spyOn(THREE.ShaderMaterial.prototype, 'dispose')
    const onStatsChange = vi.fn()
    const onTelemetryChange = vi.fn()

    const { unmount } = render(
      <BismuthCrystalMesh
        params={DEFAULT_BISMUTH_PARAMS}
        growthNonce={0}
        isPaused={false}
        isInteracting={false}
        initialProgress={0}
        onStatsChange={onStatsChange}
        onTelemetryChange={onTelemetryChange}
      />
    )

    expect(screen.getByTestId('bismuth-crystal-mesh')).toBeInTheDocument()
    expect(onStatsChange).toHaveBeenCalledTimes(1)

    act(() => {
      runFrames(20, 0.05)
    })

    const lastTelemetry = onTelemetryChange.mock.calls.at(-1)?.[0]
    expect(lastTelemetry.progress).toBeGreaterThan(0.1)
    expect(lastTelemetry.tempC).toBeLessThan(271.5)

    unmount()
    expect(geomDisposeSpy).toHaveBeenCalled()
    expect(matDisposeSpy).toHaveBeenCalled()

    geomDisposeSpy.mockRestore()
    matDisposeSpy.mockRestore()
  })

  it('freezes growth and rotation when isPaused is true', () => {
    const onTelemetryChange = vi.fn()

    render(
      <BismuthCrystalMesh
        params={DEFAULT_BISMUTH_PARAMS}
        growthNonce={0}
        isPaused={true}
        initialProgress={0.25}
        onTelemetryChange={onTelemetryChange}
      />
    )

    onTelemetryChange.mockClear()

    act(() => {
      runFrames(15, 0.05)
    })

    expect(onTelemetryChange).not.toHaveBeenCalled()
  })
})
