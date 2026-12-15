import * as THREE from 'three'
import {
  RampSpec,
  evaluateRampHeight,
} from '@/features/marbles/math/marbleSkateparkTypes'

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
  const deckXs = [
    -hw,
    -stripHalfW,
    -stripHalfW * 0.5,
    0,
    stripHalfW * 0.5,
    stripHalfW,
    hw,
  ]
  const stripXs = [-stripHalfW, -stripHalfW * 0.5, 0, stripHalfW * 0.5, stripHalfW]
  const deckCols = deckXs.length
  const stripCols = stripXs.length

  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const z = -hl + u * ramp.length
    const y = evaluateRampHeight(ramp, u)
    for (let c = 0; c < deckCols; c++) {
      deckPositions.push(deckXs[c], y, z)
    }

    const stripY = y + 0.022
    const stripV = Math.max(0, Math.min(1, (u - 0.04) / 0.92))
    for (let c = 0; c < stripCols; c++) {
      const sx = stripXs[c]
      const su = (sx + stripHalfW) / (2 * stripHalfW)
      stripPositions.push(sx, stripY, z)
      stripUvs.push(su, stripV)
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let c = 0; c < deckCols - 1; c++) {
      const a = i * deckCols + c
      const b = a + 1
      const cIdx = (i + 1) * deckCols + c
      const d = cIdx + 1
      deckIndices.push(a, cIdx, b, b, cIdx, d)
    }
    for (let c = 0; c < stripCols - 1; c++) {
      const a = i * stripCols + c
      const b = a + 1
      const cIdx = (i + 1) * stripCols + c
      const d = cIdx + 1
      stripIndices.push(a, cIdx, b, b, cIdx, d)
    }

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

  // Subdivided solid opaque back wall at z = +hl so wide ramps conform smoothly to floor curvature
  const backWidthSegs = 8
  const backPositions: number[] = []
  const lipPoints: THREE.Vector3[] = []
  for (let s = 0; s < backWidthSegs; s++) {
    const x0 = -hw + (s / backWidthSegs) * ramp.width
    const x1 = -hw + ((s + 1) / backWidthSegs) * ramp.width
    backPositions.push(
      x0, 0, hl,
      x0, ramp.height, hl,
      x1, ramp.height, hl,
      x0, 0, hl,
      x1, ramp.height, hl,
      x1, 0, hl
    )
    lipPoints.push(
      new THREE.Vector3(x0, ramp.height, hl),
      new THREE.Vector3(x1, ramp.height, hl)
    )
    wirePoints.push(
      new THREE.Vector3(x0, 0, hl),
      new THREE.Vector3(x1, 0, hl),
      new THREE.Vector3(x0, 0, -hl),
      new THREE.Vector3(x1, 0, -hl)
    )
  }

  // Bottom side edges and vertical back outline wires
  wirePoints.push(
    new THREE.Vector3(-hw, 0, -hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(hw, 0, -hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(-hw, 0, hl),
    new THREE.Vector3(-hw, ramp.height, hl),
    new THREE.Vector3(hw, 0, hl),
    new THREE.Vector3(hw, ramp.height, hl)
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
  backWallGeo.setAttribute('position', new THREE.Float32BufferAttribute(backPositions, 3))
  backWallGeo.computeVertexNormals()

  const wireGeo = new THREE.BufferGeometry().setFromPoints(wirePoints)
  const lipGeo = new THREE.BufferGeometry().setFromPoints(lipPoints)

  return { deckGeo, boostStripGeo, sideWallsGeo, backWallGeo, wireGeo, lipGeo }
}
