import * as THREE from 'three'
import {
  RampSpec,
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
  evaluateRampHeight,
} from '@/features/marbles/math/marbleSkatepark'

export interface RampGeometries {
  deckGeo: THREE.BufferGeometry
  boostStripGeo: THREE.BufferGeometry
  sideWallsGeo: THREE.BufferGeometry
  backWallGeo: THREE.BufferGeometry
  wireGeo: THREE.BufferGeometry
  lipGeo: THREE.BufferGeometry
}

/**
 * Builds curved deck, booster chevron strip, solid side/back walls, structural wireframe,
 * and lip highlight `BufferGeometry` instances for a single skatepark ramp.
 */
export function buildRampGeometries(ramp: RampSpec): RampGeometries {
  const segs = 12
  const hw = ramp.width * 0.5
  const hl = ramp.length * 0.5

  const deckPositions: number[] = []
  const deckIndices: number[] = []
  const stripPositions: number[] = []
  const stripUvs: number[] = []
  const stripIndices: number[] = []
  const sidePositions: number[] = []
  const wirePoints: THREE.Vector3[] = []

  const stripHalfW = hw * 0.64

  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const z = -hl + u * ramp.length
    const y = evaluateRampHeight(ramp, u)
    deckPositions.push(-hw, y, z, hw, y, z)

    const stripY = y + 0.012
    const stripV = Math.max(0, Math.min(1, (u - 0.04) / 0.92))
    stripPositions.push(-stripHalfW, stripY, z, stripHalfW, stripY, z)
    stripUvs.push(0, stripV, 1, stripV)
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2
    const b = i * 2 + 1
    const c = (i + 1) * 2
    const d = (i + 1) * 2 + 1
    deckIndices.push(a, c, b, b, c, d)
    stripIndices.push(a, c, b, b, c, d)

    const u0 = i / segs
    const u1 = (i + 1) / segs
    const z0 = -hl + u0 * ramp.length
    const z1 = -hl + u1 * ramp.length
    const y0 = evaluateRampHeight(ramp, u0)
    const y1 = evaluateRampHeight(ramp, u1)

    // Left solid side wall quad (-hw)
    sidePositions.push(
      -hw, 0, z0,
      -hw, y0, z0,
      -hw, y1, z1,
      -hw, 0, z0,
      -hw, y1, z1,
      -hw, 0, z1
    )

    // Right solid side wall quad (+hw)
    sidePositions.push(
      hw, 0, z0,
      hw, y1, z1,
      hw, y0, z0,
      hw, 0, z0,
      hw, 0, z1,
      hw, y1, z1
    )

    // Structural wire edges along ramp curve
    wirePoints.push(
      new THREE.Vector3(-hw, y0, z0),
      new THREE.Vector3(-hw, y1, z1),
      new THREE.Vector3(hw, y0, z0),
      new THREE.Vector3(hw, y1, z1)
    )
    if (i % 3 === 0) {
      wirePoints.push(new THREE.Vector3(-hw, y0, z0), new THREE.Vector3(hw, y0, z0))
    }
  }

  // Solid opaque back wall at z = +hl
  const backPositions = new Float32Array([
    -hw, 0, hl,
    -hw, ramp.height, hl,
    hw, ramp.height, hl,
    -hw, 0, hl,
    hw, ramp.height, hl,
    hw, 0, hl,
  ])

  // Bottom and vertical back outline wires
  wirePoints.push(
    new THREE.Vector3(-hw, 0, -hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(hw, 0, -hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(-hw, ramp.height, hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(hw, ramp.height, hl),
    new THREE.Vector3(-hw, 0, -hl),
    new THREE.Vector3(hw, 0, -hl)
  )

  const deckGeo = new THREE.BufferGeometry()
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPositions, 3))
  deckGeo.setIndex(deckIndices)
  deckGeo.computeVertexNormals()

  const boostStripGeo = new THREE.BufferGeometry()
  boostStripGeo.setAttribute('position', new THREE.Float32BufferAttribute(stripPositions, 3))
  boostStripGeo.setAttribute('uv', new THREE.Float32BufferAttribute(stripUvs, 2))
  boostStripGeo.setIndex(stripIndices)

  const sideWallsGeo = new THREE.BufferGeometry()
  sideWallsGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePositions, 3))
  sideWallsGeo.computeVertexNormals()

  const backWallGeo = new THREE.BufferGeometry()
  backWallGeo.setAttribute('position', new THREE.BufferAttribute(backPositions, 3))
  backWallGeo.computeVertexNormals()

  const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints)
  const lipGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-hw, ramp.height, hl),
    new THREE.Vector3(hw, ramp.height, hl),
  ])

  return { deckGeo, boostStripGeo, sideWallsGeo, backWallGeo, wireGeo, lipGeo }
}

/**
 * Builds the center cardinal hub square frame and outer skatepark arena perimeter rail lines.
 */
export function buildArenaBorderAndHubGeometry(
  centerX: number,
  centerZ: number
): THREE.BufferGeometry {
  const s = 1.82
  const hx = SKATEPARK_ARENA_HALF_X
  const minZ = SKATEPARK_ARENA_MIN_Z
  const maxZ = SKATEPARK_ARENA_MAX_Z

  return new THREE.BufferGeometry().setFromPoints([
    // Center cardinal hub square frame
    new THREE.Vector3(centerX - s, 0.025, centerZ - s),
    new THREE.Vector3(centerX + s, 0.025, centerZ - s),
    new THREE.Vector3(centerX + s, 0.025, centerZ - s),
    new THREE.Vector3(centerX + s, 0.025, centerZ + s),
    new THREE.Vector3(centerX + s, 0.025, centerZ + s),
    new THREE.Vector3(centerX - s, 0.025, centerZ + s),
    new THREE.Vector3(centerX - s, 0.025, centerZ + s),
    new THREE.Vector3(centerX - s, 0.025, centerZ - s),
    // Outer physical arena boundary rails
    new THREE.Vector3(-hx, 0.03, minZ),
    new THREE.Vector3(hx, 0.03, minZ),
    new THREE.Vector3(hx, 0.03, minZ),
    new THREE.Vector3(hx, 0.03, maxZ),
    new THREE.Vector3(hx, 0.03, maxZ),
    new THREE.Vector3(-hx, 0.03, maxZ),
    new THREE.Vector3(-hx, 0.03, maxZ),
    new THREE.Vector3(-hx, 0.03, minZ),
  ])
}
