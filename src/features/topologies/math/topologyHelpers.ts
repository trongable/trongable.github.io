import type React from 'react'
import * as THREE from 'three'

/**
 * Smoothly interpolates a topology group's scale and opacity toward expanded or
 * collapsed state in-place, enforcing the energy-governance sleep guard.
 *
 * @returns `true` when collapsed and fully shrunk (`<= 0.051`), signaling the
 * caller's `useFrame` loop to exit early and skip all math/buffer writes.
 */
export function updateExpandCollapse(
  group: THREE.Group,
  currentScale: React.MutableRefObject<number>,
  currentOpacity: React.MutableRefObject<number>,
  isExpanded: boolean,
  delta: number
): boolean {
  const targetScale = isExpanded ? 1 : 0.05
  const targetOpacity = isExpanded ? 1 : 0
  const alpha = Math.min(delta * 4.5, 1)

  currentScale.current = THREE.MathUtils.lerp(currentScale.current, targetScale, alpha)
  currentOpacity.current = THREE.MathUtils.lerp(currentOpacity.current, targetOpacity, alpha)

  group.scale.setScalar(currentScale.current)
  group.visible = currentScale.current > 0.06

  // Sleep guard: bypass calculations when collapsed and fully shrunk
  if (!isExpanded && currentScale.current <= 0.051) {
    if (group.visible) group.visible = false
    return true
  }

  return false
}

/**
 * Resolves a numeric value or React mutable ref holding a number (defaulting to `fallback`).
 */
export function resolveNumericOrRef(
  value: number | React.MutableRefObject<number> | undefined,
  fallback = 1
): number {
  if (typeof value === 'object' && value !== null && 'current' in value) {
    return value.current
  }
  return typeof value === 'number' ? value : fallback
}

/**
 * Samples a closed 3D parametric curve over `[0, 2pi]` into a `CatmullRomCurve3`.
 */
export function createClosedParametricCurve(
  segments: number,
  samplePoint: (theta: number) => THREE.Vector3
): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = []
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2
    points.push(samplePoint(theta))
  }
  return new THREE.CatmullRomCurve3(points, true)
}
