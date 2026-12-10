import * as THREE from 'three'

/**
 * Builds the subdivided floor wireframe grid and occluded backing plane geometries for `MeshFloor`.
 */
export function buildMeshFloorGeometries(): {
  gridGeo: THREE.BufferGeometry
  backingGeo: THREE.PlaneGeometry
} {
  const halfW = 24
  const minZ = -24
  const maxZ = 18
  const step = 0.75

  const xCount = Math.floor((halfW * 2 + 0.001) / step) + 1
  const zSegs = Math.ceil((maxZ - minZ - 0.001) / step)
  const zCount = Math.floor((maxZ - minZ + 0.001) / step) + 1
  const xSegs = Math.ceil((halfW * 2 - 0.001) / step)
  const totalFloats = (xCount * zSegs + zCount * xSegs) * 6

  const positions = new Float32Array(totalFloats)
  let offset = 0

  for (let x = -halfW; x <= halfW + 0.001; x += step) {
    for (let z = minZ; z < maxZ - 0.001; z += step) {
      const nextZ = Math.min(maxZ, z + step)
      positions[offset++] = x
      positions[offset++] = 0
      positions[offset++] = z
      positions[offset++] = x
      positions[offset++] = 0
      positions[offset++] = nextZ
    }
  }
  for (let z = minZ; z <= maxZ + 0.001; z += step) {
    for (let x = -halfW; x < halfW - 0.001; x += step) {
      const nextX = Math.min(halfW, x + step)
      positions[offset++] = x
      positions[offset++] = 0
      positions[offset++] = z
      positions[offset++] = nextX
      positions[offset++] = 0
      positions[offset++] = z
    }
  }

  const gridGeo = new THREE.BufferGeometry()
  gridGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(offset === totalFloats ? positions : positions.subarray(0, offset), 3)
  )
  // Subdivide backing plane to match grid curvature so concave dips never occlude sunken marbles
  const backingGeo = new THREE.PlaneGeometry(halfW * 2, maxZ - minZ, 64, 56)
  backingGeo.rotateX(-Math.PI / 2)

  return { gridGeo, backingGeo }
}
