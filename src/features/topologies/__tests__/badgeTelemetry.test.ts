import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  computeBadgeCameraDistance,
  createTelemetryScratch,
  formatTelemetryLabel,
  syncTelemetryLabel,
} from '@/features/topologies/badge/badgeTelemetry'

describe('badgeTelemetry', () => {
  it('formats distance and optional XYZ coordinates for euclid and view/world depth', () => {
    expect(formatTelemetryLabel(5.0, 'euclid', false, 'world', undefined)).toBe('d: 5.00')
    expect(formatTelemetryLabel(4.25, 'depth', false, 'world', 'V10 outer')).toBe(
      '[V10 outer] depth: 4.25'
    )
    expect(formatTelemetryLabel(6.1, 'euclid', true, 'view', undefined, 1.2, -0.5, 0.91)).toBe(
      'd: 6.10\nx: 1.20  y: -0.50  z: +0.91'
    )
  })

  it('computes Euclidean and view-plane depth distances without allocations', () => {
    const cam = new THREE.PerspectiveCamera(46, 1, 0.1, 100)
    cam.position.set(0, 0, 5)
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()

    const scratch = createTelemetryScratch()
    const worldPos = new THREE.Vector3(3, 0, 1)

    const euclid = computeBadgeCameraDistance(cam, worldPos, 'euclid', scratch)
    expect(euclid).toBeCloseTo(5.0, 5)

    const depth = computeBadgeCameraDistance(cam, worldPos, 'depth', scratch)
    expect(depth).toBeCloseTo(4.0, 5)
  })

  it('throttles label updates below 0.01 spatial delta and updates when delta >= 0.01', () => {
    const cam = new THREE.PerspectiveCamera(46, 1, 0.1, 100)
    cam.position.set(0, 0, 5)
    cam.updateMatrixWorld()
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert()

    const scratch = createTelemetryScratch()
    let syncCount = 0
    const distText = {
      text: '',
      sync: () => {
        syncCount++
      },
    }

    syncTelemetryLabel(
      distText,
      cam,
      new THREE.Vector3(0, 0, 0),
      5.0,
      'euclid',
      true,
      'world',
      undefined,
      scratch
    )
    expect(syncCount).toBe(1)
    expect(distText.text).toContain('d: 5.00')

    // Below 0.01 threshold -> skipped
    syncTelemetryLabel(
      distText,
      cam,
      new THREE.Vector3(0.002, 0, 0),
      5.002,
      'euclid',
      true,
      'world',
      undefined,
      scratch
    )
    expect(syncCount).toBe(1)

    // Above 0.01 threshold -> syncs again
    syncTelemetryLabel(
      distText,
      cam,
      new THREE.Vector3(0.1, 0, 0),
      5.05,
      'euclid',
      true,
      'world',
      undefined,
      scratch
    )
    expect(syncCount).toBe(2)
    expect(distText.text).toContain('d: 5.05')
  })
})
