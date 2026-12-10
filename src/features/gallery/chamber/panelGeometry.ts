import * as THREE from 'three'
import {
  computeSphericalPosition,
  type MediaKind,
} from '@/features/gallery/data/galleryData'
import type { WallSlotSpec } from '@/features/gallery/data/galleryLayout'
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

  const screenPos = geos.screenGeo.attributes.position
  const screenLen = Math.min(screenPos.count, geos.screenFlatX.length)
  for (let i = 0; i < screenLen; i++) {
    const fx = geos.screenFlatX[i]
    const fy = geos.screenFlatY[i]
    const cx = geos.screenCurvedX[i]
    const cy = geos.screenCurvedY[i]
    const cz = geos.screenCurvedZ[i]
    const baseX = fx + c * (cx - fx)
    const baseY = fy + c * (cy - fy)
    const baseZ = c * cz
    screenPos.setXYZ(
      i,
      baseX + w * (geos.screenWallX[i] - baseX),
      baseY + w * (geos.screenWallY[i] - baseY),
      baseZ + w * (geos.screenWallZ[i] - baseZ)
    )
  }
  screenPos.needsUpdate = true

  const borderPos = geos.borderGeo.attributes.position
  const borderLen = Math.min(borderPos.count, geos.borderFlatX.length)
  for (let i = 0; i < borderLen; i++) {
    const fx = geos.borderFlatX[i]
    const fy = geos.borderFlatY[i]
    const cx = geos.borderCurvedX[i]
    const cy = geos.borderCurvedY[i]
    const cz = geos.borderCurvedZ[i]
    const baseX = fx + c * (cx - fx)
    const baseY = fy + c * (cy - fy)
    const baseZ = c * cz
    borderPos.setXYZ(
      i,
      baseX + w * (geos.borderWallX[i] - baseX),
      baseY + w * (geos.borderWallY[i] - baseY),
      baseZ + w * (geos.borderWallZ[i] - baseZ)
    )
  }
  borderPos.needsUpdate = true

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
  const clampedHw = Math.min(hw, Rh * 0.99)
  const alphaMax = Math.asin(clampedHw / Rh)

  // Precompute local transform for double-curved wall patch if wallSlot is supplied
  const hasWallTarget = Boolean(wallSlot && wallRadius && wallRadius > 0)
  const wallCenter = new THREE.Vector3()
  const invWallQuat = new THREE.Quaternion()
  const scratchWallWorld = new THREE.Vector3()
  if (hasWallTarget && wallSlot && wallRadius) {
    computeSphericalPosition(wallRadius, wallSlot.azimuthDeg, wallSlot.elevationDeg, wallCenter)
    computeInwardSphereQuaternion(wallCenter, invWallQuat).invert()
  }

  const computeLocalPoint = (
    uNorm: number,
    vNorm: number,
    out: { fx: number; fy: number; cx: number; cy: number; cz: number; wx: number; wy: number; wz: number }
  ) => {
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

  const screenFlatX = new Float32Array(posAttr.count)
  const screenFlatY = new Float32Array(posAttr.count)
  const screenCurvedX = new Float32Array(posAttr.count)
  const screenCurvedY = new Float32Array(posAttr.count)
  const screenCurvedZ = new Float32Array(posAttr.count)
  const screenWallX = new Float32Array(posAttr.count)
  const screenWallY = new Float32Array(posAttr.count)
  const screenWallZ = new Float32Array(posAttr.count)

  const pt = { fx: 0, fy: 0, cx: 0, cy: 0, cz: 0, wx: 0, wy: 0, wz: 0 }
  for (let i = 0; i < posAttr.count; i++) {
    const rawX = posAttr.getX(i)
    const rawY = posAttr.getY(i)
    const uNorm = hw > 0 ? rawX / hw : 0
    const vNorm = hh > 0 ? rawY / hh : 0
    computeLocalPoint(uNorm, vNorm, pt)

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
    computeLocalPoint(uNorm, vNorm, pt)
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

  const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPoints)
  const borderFlatX = new Float32Array(borderFlatXArr)
  const borderFlatY = new Float32Array(borderFlatYArr)
  const borderCurvedX = new Float32Array(borderCurvedXArr)
  const borderCurvedY = new Float32Array(borderCurvedYArr)
  const borderCurvedZ = new Float32Array(borderCurvedZArr)
  const borderWallX = new Float32Array(borderWallXArr)
  const borderWallY = new Float32Array(borderWallYArr)
  const borderWallZ = new Float32Array(borderWallZArr)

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
  borderGeo.computeBoundingSphere()
  if (screenGeo.boundingSphere) {
    screenGeo.boundingSphere.center.copy(restBoundCenter)
    screenGeo.boundingSphere.radius = restBoundRadius
  }
  if (borderGeo.boundingSphere) {
    borderGeo.boundingSphere.center.copy(restBoundCenter)
    borderGeo.boundingSphere.radius = restBoundRadius
  }

  // 4 orthogonal 90° L-bracket corner reticles curved along Rh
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
  const reticleGeo = new THREE.BufferGeometry().setFromPoints(reticlePoints)

  let playRingGeo: THREE.BufferGeometry | null = null
  let playTriangleGeo: THREE.BufferGeometry | null = null

  if (mediaType === 'video') {
    const ringPts: THREE.Vector3[] = []
    const rSegs = 32
    for (let i = 0; i <= rSegs; i++) {
      const a = (i / rSegs) * Math.PI * 2
      ringPts.push(new THREE.Vector3(0.20 * Math.cos(a), 0.20 * Math.sin(a), 0.02))
    }
    playRingGeo = new THREE.BufferGeometry().setFromPoints(ringPts)

    playTriangleGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.06, 0.085, 0.02),
      new THREE.Vector3(0.095, 0, 0.02),
      new THREE.Vector3(-0.06, -0.085, 0.02),
    ])
  }

  return {
    screenGeo,
    borderGeo,
    reticleGeo,
    playRingGeo,
    playTriangleGeo,
    screenFlatX,
    screenFlatY,
    screenCurvedX,
    screenCurvedY,
    screenCurvedZ,
    screenWallX,
    screenWallY,
    screenWallZ,
    borderFlatX,
    borderFlatY,
    borderCurvedX,
    borderCurvedY,
    borderCurvedZ,
    borderWallX,
    borderWallY,
    borderWallZ,
    restBoundCenter,
    restBoundRadius,
    wallBoundCenter,
    wallBoundRadius,
  }
}
