import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
  SkateparkLayout,
} from '@/features/marbles/math/marbleSkateparkTypes'
import { buildRampGeometries } from '@/features/marbles/scene/rampGeometryBuilder'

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
  pushSubdividedLine(points, -hx, 0.03, minZ, hx, minZ, 32)
  pushSubdividedLine(points, hx, 0.03, minZ, hx, maxZ, 32)
  pushSubdividedLine(points, hx, 0.03, maxZ, -hx, maxZ, 32)
  pushSubdividedLine(points, -hx, 0.03, maxZ, -hx, minZ, 32)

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

/**
 * Disposes every merged geometry batch created by `buildMergedSkateparkBatches`.
 */
export function disposeMergedSkateparkBatches(batches: MergedSkateparkBatches): void {
  batches.rampsDeckGeo.dispose()
  batches.rampsSideWallsGeo.dispose()
  batches.rampsBackWallsGeo.dispose()
  batches.rampsWireGeo.dispose()
  batches.rampsLipGeo.dispose()
  batches.boostAndFeederPadsGeo.dispose()
  batches.borderPadsGeo.dispose()
}
