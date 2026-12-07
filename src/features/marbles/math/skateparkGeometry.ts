import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  RampSpec,
  SkateparkLayout,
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

function pushSubdividedLine(
  points: THREE.Vector3[],
  x0: number,
  y: number,
  z0: number,
  x1: number,
  z1: number,
  segments: number
): void {
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments
    const t1 = (i + 1) / segments
    points.push(
      new THREE.Vector3(x0 + (x1 - x0) * t0, y, z0 + (z1 - z0) * t0),
      new THREE.Vector3(x0 + (x1 - x0) * t1, y, z0 + (z1 - z0) * t1)
    )
  }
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
  const points: THREE.Vector3[] = []

  // Center cardinal hub square frame (subdivided so lines bend with curved floor wells)
  pushSubdividedLine(points, centerX - s, 0.025, centerZ - s, centerX + s, centerZ - s, 8)
  pushSubdividedLine(points, centerX + s, 0.025, centerZ - s, centerX + s, centerZ + s, 8)
  pushSubdividedLine(points, centerX + s, 0.025, centerZ + s, centerX - s, centerZ + s, 8)
  pushSubdividedLine(points, centerX - s, 0.025, centerZ + s, centerX - s, centerZ - s, 8)

  // Outer physical arena boundary rails
  pushSubdividedLine(points, -hx, 0.03, minZ, hx, minZ, 16)
  pushSubdividedLine(points, hx, 0.03, minZ, hx, maxZ, 16)
  pushSubdividedLine(points, hx, 0.03, maxZ, -hx, maxZ, 16)
  pushSubdividedLine(points, -hx, 0.03, maxZ, -hx, minZ, 16)

  return new THREE.BufferGeometry().setFromPoints(points)
}

export interface MergedSkateparkBatches {
  rampsDeckGeo: THREE.BufferGeometry
  rampsSideWallsGeo: THREE.BufferGeometry
  rampsBackWallsGeo: THREE.BufferGeometry
  rampsWireGeo: THREE.BufferGeometry
  rampsLipGeo: THREE.BufferGeometry
  boostAndFeederPadsGeo: THREE.BufferGeometry
  borderPadsGeo: THREE.BufferGeometry
}

function mergeAndDispose(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geos.length === 0) return new THREE.BufferGeometry()
  const merged = mergeGeometries(geos, false) ?? new THREE.BufferGeometry()
  for (let i = 0; i < geos.length; i++) {
    geos[i].dispose()
  }
  return merged
}

/**
 * Merges static skatepark ramps and non-hub accelerator pads into shared world-space
 * `BufferGeometry` batches so `SkateparkArena` renders in ~11 draw calls instead of 65.
 */
export function buildMergedSkateparkBatches(
  layout: SkateparkLayout,
  basePadGeo: THREE.BufferGeometry
): MergedSkateparkBatches {
  const mat4 = new THREE.Matrix4()
  const pos = new THREE.Vector3()
  const quat = new THREE.Quaternion()
  const scale = new THREE.Vector3()
  const euler = new THREE.Euler()

  const deckList: THREE.BufferGeometry[] = []
  const sideList: THREE.BufferGeometry[] = []
  const backList: THREE.BufferGeometry[] = []
  const wireList: THREE.BufferGeometry[] = []
  const lipList: THREE.BufferGeometry[] = []
  const boostAndFeederList: THREE.BufferGeometry[] = []
  const borderPadList: THREE.BufferGeometry[] = []

  scale.set(1, 1, 1)
  for (let i = 0; i < layout.ramps.length; i++) {
    const ramp = layout.ramps[i]
    pos.set(ramp.x, 0, ramp.z)
    euler.set(0, ramp.angle, 0)
    quat.setFromEuler(euler)
    mat4.compose(pos, quat, scale)

    const built = buildRampGeometries(ramp)
    built.deckGeo.applyMatrix4(mat4)
    built.sideWallsGeo.applyMatrix4(mat4)
    built.backWallGeo.applyMatrix4(mat4)
    built.wireGeo.applyMatrix4(mat4)
    built.lipGeo.applyMatrix4(mat4)
    built.boostStripGeo.applyMatrix4(mat4)

    deckList.push(built.deckGeo)
    sideList.push(built.sideWallsGeo)
    backList.push(built.backWallGeo)
    wireList.push(built.wireGeo)
    lipList.push(built.lipGeo)
    boostAndFeederList.push(built.boostStripGeo)
  }

  for (let i = 0; i < layout.pads.length; i++) {
    const pad = layout.pads[i]
    if (pad.isCenterCardinal) continue

    pos.set(pad.x, 0.015, pad.z)
    euler.set(0, pad.angle, 0)
    quat.setFromEuler(euler)
    scale.set(pad.width, 1, pad.length)
    mat4.compose(pos, quat, scale)

    const cloned = basePadGeo.clone()
    // Match boostStripGeo attributes (position + uv only) for mergeGeometries compatibility
    cloned.deleteAttribute('normal')
    cloned.applyMatrix4(mat4)

    if (pad.isBorderPad) {
      borderPadList.push(cloned)
    } else {
      boostAndFeederList.push(cloned)
    }
  }

  return {
    rampsDeckGeo: mergeAndDispose(deckList),
    rampsSideWallsGeo: mergeAndDispose(sideList),
    rampsBackWallsGeo: mergeAndDispose(backList),
    rampsWireGeo: mergeAndDispose(wireList),
    rampsLipGeo: mergeAndDispose(lipList),
    boostAndFeederPadsGeo: mergeAndDispose(boostAndFeederList),
    borderPadsGeo: mergeAndDispose(borderPadList),
  }
}
