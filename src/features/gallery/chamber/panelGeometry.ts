import * as THREE from 'three'
import type { MediaKind } from '@/features/gallery/data/galleryCatalog'
import {
  type WallSlotSpec,
  computeSphericalPosition,
} from '@/features/gallery/data/galleryLayout'
import { computeInwardSphereQuaternion } from '@/features/gallery/chamber/panelLayoutMath'

export interface CurvedPanelGeometries {
  screenGeo: THREE.PlaneGeometry
  borderGeo: THREE.BufferGeometry
  reticleGeo: THREE.BufferGeometry
  playRingGeo: THREE.BufferGeometry | null
  playTriangleGeo: THREE.BufferGeometry | null
  screenFlatX: Float32Array
  screenFlatY: Float32Array
  screenCurvedX: Float32Array
  screenCurvedY: Float32Array
  screenCurvedZ: Float32Array
  screenWallX: Float32Array
  screenWallY: Float32Array
  screenWallZ: Float32Array
  borderFlatX: Float32Array
  borderFlatY: Float32Array
  borderCurvedX: Float32Array
  borderCurvedY: Float32Array
  borderCurvedZ: Float32Array
  borderWallX: Float32Array
  borderWallY: Float32Array
  borderWallZ: Float32Array
  restBoundCenter: THREE.Vector3
  restBoundRadius: number
  wallBoundCenter: THREE.Vector3
  wallBoundRadius: number
}

function morphPositionAttribute(
  posAttr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  flatX: Float32Array,
  flatY: Float32Array,
  curvedX: Float32Array,
  curvedY: Float32Array,
  curvedZ: Float32Array,
  wallX: Float32Array,
  wallY: Float32Array,
  wallZ: Float32Array,
  curveFactor: number,
  wallFactor: number
): void {
  const len = Math.min(posAttr.count, flatX.length)
  for (let i = 0; i < len; i++) {
    const fx = flatX[i]
    const fy = flatY[i]
    const baseX = fx + curveFactor * (curvedX[i] - fx)
    const baseY = fy + curveFactor * (curvedY[i] - fy)
    const baseZ = curveFactor * curvedZ[i]
    posAttr.setXYZ(
      i,
      baseX + wallFactor * (wallX[i] - baseX),
      baseY + wallFactor * (wallY[i] - baseY),
      baseZ + wallFactor * (wallZ[i] - baseZ)
    )
  }
  posAttr.needsUpdate = true
}

/**
 * Interpolates a panel's screen and perimeter border geometries across planar
 * (`curveFactor = 0, wallFactor = 0`), cylindrical (`curveFactor = 1, wallFactor = 0`),
 * and double-curved spherical wall cell (`wallFactor = 1`) shapes with zero heap allocations.
 */
export function applyPanelShape(
  geos: CurvedPanelGeometries,
  curveFactor: number,
  wallFactor = 0
): void {
  const c = Math.max(0, Math.min(1, curveFactor))
  const w = Math.max(0, Math.min(1, wallFactor))

  morphPositionAttribute(
    geos.screenGeo.attributes.position,
    geos.screenFlatX,
    geos.screenFlatY,
    geos.screenCurvedX,
    geos.screenCurvedY,
    geos.screenCurvedZ,
    geos.screenWallX,
    geos.screenWallY,
    geos.screenWallZ,
    c,
    w
  )

  morphPositionAttribute(
    geos.borderGeo.attributes.position,
    geos.borderFlatX,
    geos.borderFlatY,
    geos.borderCurvedX,
    geos.borderCurvedY,
    geos.borderCurvedZ,
    geos.borderWallX,
    geos.borderWallY,
    geos.borderWallZ,
    c,
    w
  )

  const boundRadius = geos.restBoundRadius + w * (geos.wallBoundRadius - geos.restBoundRadius)
  if (geos.screenGeo.boundingSphere) {
    geos.screenGeo.boundingSphere.center.lerpVectors(geos.restBoundCenter, geos.wallBoundCenter, w)
    geos.screenGeo.boundingSphere.radius = boundRadius
  }
  if (geos.borderGeo.boundingSphere) {
    geos.borderGeo.boundingSphere.center.lerpVectors(geos.restBoundCenter, geos.wallBoundCenter, w)
    geos.borderGeo.boundingSphere.radius = boundRadius
  }
}

/**
 * Interpolates a panel's screen and perimeter border geometries between planar
 * (`curveFactor = 0`) and cylindrical sphere curvature `Rh` (`curveFactor = 1`)
 * with zero per-frame heap allocations.
 */
export function applyPanelCurvature(geos: CurvedPanelGeometries, curveFactor: number): void {
  applyPanelShape(geos, curveFactor, 0)
}

interface ProjectedVertexSample {
  fx: number
  fy: number
  cx: number
  cy: number
  cz: number
  wx: number
  wy: number
  wz: number
}

function createPanelPointProjector(
  hw: number,
  hh: number,
  Rh: number,
  wallSlot?: WallSlotSpec,
  wallRadius?: number
) {
  const clampedHw = Math.min(hw, Rh * 0.99)
  const alphaMax = Math.asin(clampedHw / Rh)
  const hasWallTarget = Boolean(wallSlot && wallRadius && wallRadius > 0)
  const wallCenter = new THREE.Vector3()
  const invWallQuat = new THREE.Quaternion()
  const scratchWallWorld = new THREE.Vector3()

  if (hasWallTarget && wallSlot && wallRadius) {
    computeSphericalPosition(wallRadius, wallSlot.azimuthDeg, wallSlot.elevationDeg, wallCenter)
    computeInwardSphereQuaternion(wallCenter, invWallQuat).invert()
  }

  return (uNorm: number, vNorm: number, out: ProjectedVertexSample): void => {
    const alpha = uNorm * alphaMax
    const fx = (alpha / alphaMax) * clampedHw
    const fy = vNorm * hh
    const cx = Rh * Math.sin(alpha)
    const cy = fy
    const cz = Rh * (1 - Math.cos(alpha))

    out.fx = fx
    out.fy = fy
    out.cx = cx
    out.cy = cy
    out.cz = cz

    if (hasWallTarget && wallSlot && wallRadius) {
      const azimDeg = wallSlot.azimuthDeg + uNorm * wallSlot.cellHalfAzimDeg
      const elevDeg = wallSlot.elevationDeg + vNorm * wallSlot.cellHalfElevDeg
      computeSphericalPosition(wallRadius, azimDeg, elevDeg, scratchWallWorld)
      scratchWallWorld.sub(wallCenter).applyQuaternion(invWallQuat)
      out.wx = scratchWallWorld.x
      out.wy = scratchWallWorld.y
      out.wz = scratchWallWorld.z
    } else {
      out.wx = cx
      out.wy = cy
      out.wz = cz
    }
  }
}

function buildBorderGeometryData(
  segX: number,
  segY: number,
  projectPoint: (uNorm: number, vNorm: number, out: ProjectedVertexSample) => void,
  pt: ProjectedVertexSample
) {
  const borderPoints: THREE.Vector3[] = []
  const borderFlatXArr: number[] = []
  const borderFlatYArr: number[] = []
  const borderCurvedXArr: number[] = []
  const borderCurvedYArr: number[] = []
  const borderCurvedZArr: number[] = []
  const borderWallXArr: number[] = []
  const borderWallYArr: number[] = []
  const borderWallZArr: number[] = []

  const pushBorderGridPt = (uNorm: number, vNorm: number) => {
    projectPoint(uNorm, vNorm, pt)
    borderPoints.push(new THREE.Vector3(pt.cx, pt.cy, pt.cz))
    borderFlatXArr.push(pt.fx)
    borderFlatYArr.push(pt.fy)
    borderCurvedXArr.push(pt.cx)
    borderCurvedYArr.push(pt.cy)
    borderCurvedZArr.push(pt.cz)
    borderWallXArr.push(pt.wx)
    borderWallYArr.push(pt.wy)
    borderWallZArr.push(pt.wz)
  }

  for (let i = 0; i <= segX; i++) pushBorderGridPt(-1 + (2 * i) / segX, -1)
  for (let i = 1; i <= segY; i++) pushBorderGridPt(1, -1 + (2 * i) / segY)
  for (let i = segX - 1; i >= 0; i--) pushBorderGridPt(-1 + (2 * i) / segX, 1)
  for (let i = segY - 1; i >= 0; i--) pushBorderGridPt(-1, -1 + (2 * i) / segY)

  return {
    borderGeo: new THREE.BufferGeometry().setFromPoints(borderPoints),
    borderFlatX: new Float32Array(borderFlatXArr),
    borderFlatY: new Float32Array(borderFlatYArr),
    borderCurvedX: new Float32Array(borderCurvedXArr),
    borderCurvedY: new Float32Array(borderCurvedYArr),
    borderCurvedZ: new Float32Array(borderCurvedZArr),
    borderWallX: new Float32Array(borderWallXArr),
    borderWallY: new Float32Array(borderWallYArr),
    borderWallZ: new Float32Array(borderWallZArr),
  }
}

function buildReticleGeometry(hw: number, hh: number, Rh: number): THREE.BufferGeometry {
  const pad = 0.045
  const leg = 0.14
  const zOffset = 0.012
  const outerHw = Math.min(hw + pad, Rh * 0.99)
  const innerHw = Math.max(0, outerHw - leg)
  const alphaPad = Math.asin(outerHw / Rh)
  const alphaInner = Math.asin(innerHw / Rh)
  const yOuter = hh + pad
  const yInner = Math.max(0, yOuter - leg)

  const reticlePoints: THREE.Vector3[] = []
  const signs = [-1, 1] as const
  for (const sx of signs) {
    for (const sy of signs) {
      const aOut = sx * alphaPad
      const aIn = sx * alphaInner
      const xOut = Rh * Math.sin(aOut)
      const zOut = Rh * (1 - Math.cos(aOut)) + zOffset
      const xIn = Rh * Math.sin(aIn)
      const zIn = Rh * (1 - Math.cos(aIn)) + zOffset

      reticlePoints.push(
        new THREE.Vector3(xOut, sy * yOuter, zOut),
        new THREE.Vector3(xOut, sy * yInner, zOut)
      )
      reticlePoints.push(
        new THREE.Vector3(xOut, sy * yOuter, zOut),
        new THREE.Vector3(xIn, sy * yOuter, zIn)
      )
    }
  }
  return new THREE.BufferGeometry().setFromPoints(reticlePoints)
}

function buildVideoPlayGeometries(): {
  playRingGeo: THREE.BufferGeometry
  playTriangleGeo: THREE.BufferGeometry
} {
  const ringPts: THREE.Vector3[] = []
  const rSegs = 32
  for (let i = 0; i <= rSegs; i++) {
    const a = (i / rSegs) * Math.PI * 2
    ringPts.push(new THREE.Vector3(0.20 * Math.cos(a), 0.20 * Math.sin(a), 0.02))
  }
  return {
    playRingGeo: new THREE.BufferGeometry().setFromPoints(ringPts),
    playTriangleGeo: new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.06, 0.085, 0.02),
      new THREE.Vector3(0.095, 0, 0.02),
      new THREE.Vector3(-0.06, -0.085, 0.02),
    ]),
  }
}

/**
 * Builds the curved screen, perimeter border, and optional video play-icon
 * geometries aligned to the sphere latitude radius `Rh`, caching planar, cylindrical,
 * and double-curved spherical wall coordinates for allocation-free runtime morphing.
 */
export function buildCurvedPanelGeometries(
  panelWidth: number,
  panelHeight: number,
  Rh: number,
  mediaType: MediaKind,
  wallSlot?: WallSlotSpec,
  wallRadius?: number
): CurvedPanelGeometries {
  const segX = 16
  const segY = 6
  const screenGeo = new THREE.PlaneGeometry(panelWidth, panelHeight, segX, segY)
  const posAttr = screenGeo.attributes.position
  const hw = panelWidth / 2
  const hh = panelHeight / 2

  const projectPoint = createPanelPointProjector(hw, hh, Rh, wallSlot, wallRadius)
  const screenFlatX = new Float32Array(posAttr.count)
  const screenFlatY = new Float32Array(posAttr.count)
  const screenCurvedX = new Float32Array(posAttr.count)
  const screenCurvedY = new Float32Array(posAttr.count)
  const screenCurvedZ = new Float32Array(posAttr.count)
  const screenWallX = new Float32Array(posAttr.count)
  const screenWallY = new Float32Array(posAttr.count)
  const screenWallZ = new Float32Array(posAttr.count)

  const pt: ProjectedVertexSample = { fx: 0, fy: 0, cx: 0, cy: 0, cz: 0, wx: 0, wy: 0, wz: 0 }
  for (let i = 0; i < posAttr.count; i++) {
    const uNorm = hw > 0 ? posAttr.getX(i) / hw : 0
    const vNorm = hh > 0 ? posAttr.getY(i) / hh : 0
    projectPoint(uNorm, vNorm, pt)

    screenFlatX[i] = pt.fx
    screenFlatY[i] = pt.fy
    screenCurvedX[i] = pt.cx
    screenCurvedY[i] = pt.cy
    screenCurvedZ[i] = pt.cz
    screenWallX[i] = pt.wx
    screenWallY[i] = pt.wy
    screenWallZ[i] = pt.wz
    posAttr.setXYZ(i, pt.cx, pt.cy, pt.cz)
  }
  posAttr.needsUpdate = true
  screenGeo.computeVertexNormals()

  const borderData = buildBorderGeometryData(segX, segY, projectPoint, pt)

  // Precompute conservative local bounding spheres for resting and wall states so Three.js
  // frustum culling only culls panels when 100% off-screen (never prematurely at viewport edges).
  const restBox = new THREE.Box3()
  const wallBox = new THREE.Box3()
  const vTmp = new THREE.Vector3()
  for (let i = 0; i < posAttr.count; i++) {
    restBox.expandByPoint(vTmp.set(screenFlatX[i], screenFlatY[i], 0))
    restBox.expandByPoint(vTmp.set(screenCurvedX[i], screenCurvedY[i], screenCurvedZ[i]))
    wallBox.expandByPoint(vTmp.set(screenWallX[i], screenWallY[i], screenWallZ[i]))
  }
  const restBoundCenter = restBox.getCenter(new THREE.Vector3())
  const wallBoundCenter = wallBox.getCenter(new THREE.Vector3())
  let restMaxR2 = 0
  let wallMaxR2 = 0
  for (let i = 0; i < posAttr.count; i++) {
    restMaxR2 = Math.max(
      restMaxR2,
      vTmp.set(screenFlatX[i], screenFlatY[i], 0).distanceToSquared(restBoundCenter),
      vTmp
        .set(screenCurvedX[i], screenCurvedY[i], screenCurvedZ[i])
        .distanceToSquared(restBoundCenter)
    )
    wallMaxR2 = Math.max(
      wallMaxR2,
      vTmp.set(screenWallX[i], screenWallY[i], screenWallZ[i]).distanceToSquared(wallBoundCenter)
    )
  }
  const restBoundRadius = Math.sqrt(restMaxR2) + 0.005
  const wallBoundRadius = Math.sqrt(wallMaxR2) + 0.005

  screenGeo.computeBoundingSphere()
  borderData.borderGeo.computeBoundingSphere()
  if (screenGeo.boundingSphere) {
    screenGeo.boundingSphere.center.copy(restBoundCenter)
    screenGeo.boundingSphere.radius = restBoundRadius
  }
  if (borderData.borderGeo.boundingSphere) {
    borderData.borderGeo.boundingSphere.center.copy(restBoundCenter)
    borderData.borderGeo.boundingSphere.radius = restBoundRadius
  }

  const reticleGeo = buildReticleGeometry(hw, hh, Rh)
  const playGeos = mediaType === 'video' ? buildVideoPlayGeometries() : null

  return {
    screenGeo,
    ...borderData,
    reticleGeo,
    playRingGeo: playGeos?.playRingGeo ?? null,
    playTriangleGeo: playGeos?.playTriangleGeo ?? null,
    screenFlatX,
    screenFlatY,
    screenCurvedX,
    screenCurvedY,
    screenCurvedZ,
    screenWallX,
    screenWallY,
    screenWallZ,
    restBoundCenter,
    restBoundRadius,
    wallBoundCenter,
    wallBoundRadius,
  }
}
