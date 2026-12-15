import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { analyticalMarbleRaycast } from '@/features/marbles/math/marbleRaycast'

describe('analyticalMarbleRaycast', () => {
  it('intersects marbles via analytical O(1) sphere raycasting without triangle tests', () => {
    const sphereMesh = new THREE.Mesh()
    sphereMesh.position.set(1, -1.5, -2)
    sphereMesh.scale.setScalar(0.32)
    sphereMesh.updateMatrixWorld()

    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(1, -1.5, 4),
      new THREE.Vector3(0, 0, -1)
    )
    const hits: THREE.Intersection[] = []
    analyticalMarbleRaycast.call(sphereMesh, raycaster, hits)

    expect(hits).toHaveLength(1)
    expect(hits[0].object).toBe(sphereMesh)
    expect(hits[0].point.z).toBeCloseTo(-2 + 0.32, 4)

    const missRaycaster = new THREE.Raycaster(
      new THREE.Vector3(2.5, -1.5, 4),
      new THREE.Vector3(0, 0, -1)
    )
    const misses: THREE.Intersection[] = []
    analyticalMarbleRaycast.call(sphereMesh, missRaycaster, misses)
    expect(misses).toHaveLength(0)
  })
})
