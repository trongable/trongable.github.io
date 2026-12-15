import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { GALLERY_DATA, computeSphericalPosition } from '@/features/gallery/data/galleryData'
import { applyPanelCurvature, applyPanelShape, buildCurvedPanelGeometries } from '@/features/gallery/chamber/panelGeometry'

describe('panelGeometry', () => {
  it('guarantees positive angular clearance between adjacent 16:9 video panels on top and bottom rows', () => {
    const R = 4.5
    const rowSeparation = 1.8
    const tierElevationRad = Math.asin(rowSeparation / R)

    const panelWidth = 1.60
    const panelHeight = 0.90
    const hw = panelWidth / 2
    const hh = panelHeight / 2

    const cornerElevationRad = tierElevationRad + Math.asin(hh / R)
    const Rcorner = R * Math.cos(cornerElevationRad)
    const cornerAlphaMaxDeg = (Math.asin(hw / Rcorner) * 180) / Math.PI
    const totalCornerSpanDeg = cornerAlphaMaxDeg * 2

    const arcDegrees = 220
    const centerStepDeg = arcDegrees / (9 - 1)
    const cornerClearanceDeg = centerStepDeg - totalCornerSpanDeg
    expect(cornerClearanceDeg).toBeGreaterThan(3.5)

    const hoveredCornerSpanDeg = ((Math.asin((hw * 1.05) / Rcorner) * 180) / Math.PI) * 2
    expect(centerStepDeg - hoveredCornerSpanDeg).toBeGreaterThan(2.0)
  })

  it('guarantees positive angular clearance in the 4-tier closed 360-degree 60-item ring', () => {
    const hw = 0.8
    const hh = 0.45

    const rB = 5.5
    const rowSepB = 1.55
    const outerElevB = Math.asin((1.5 * rowSepB) / rB)
    const cornerElevB = outerElevB + Math.asin(hh / rB)
    const rCornerB = rB * Math.cos(cornerElevB)
    const spanB = ((Math.asin(hw / rCornerB) * 180) / Math.PI) * 2
    const stepB = 360 / 15
    expect(stepB - spanB).toBeGreaterThan(4.5)
  })

  it('flattens screen and border geometry curvature to planar during fly-in and restores curve on fly-out', () => {
    const geos = buildCurvedPanelGeometries(1.6, 0.9, 5.5, 'photo')
    const screenPos = geos.screenGeo.attributes.position
    const borderPos = geos.borderGeo.attributes.position

    const initialMaxScreenZ = Math.max(
      ...Array.from({ length: screenPos.count }, (_, i) => screenPos.getZ(i))
    )
    const initialMaxBorderZ = Math.max(
      ...Array.from({ length: borderPos.count }, (_, i) => borderPos.getZ(i))
    )
    expect(initialMaxScreenZ).toBeGreaterThan(0.05)
    expect(initialMaxBorderZ).toBeGreaterThan(0.05)

    applyPanelCurvature(geos, 0)
    for (let i = 0; i < screenPos.count; i++) {
      expect(screenPos.getZ(i)).toBeCloseTo(0, 6)
    }
    for (let i = 0; i < borderPos.count; i++) {
      expect(borderPos.getZ(i)).toBeCloseTo(0, 6)
    }

    applyPanelCurvature(geos, 1)
    const restoredMaxScreenZ = Math.max(
      ...Array.from({ length: screenPos.count }, (_, i) => screenPos.getZ(i))
    )
    const restoredMaxBorderZ = Math.max(
      ...Array.from({ length: borderPos.count }, (_, i) => borderPos.getZ(i))
    )
    expect(restoredMaxScreenZ).toBeCloseTo(initialMaxScreenZ, 6)
    expect(restoredMaxBorderZ).toBeCloseTo(initialMaxBorderZ, 6)

    geos.screenGeo.dispose()
    geos.borderGeo.dispose()
    geos.reticleGeo.dispose()
  })

  it('morphs curved wall tiles onto sphere Rwall = 5.8 and avoids premature frustum culling', () => {
    const wallSlot = {
      itemIndex: 0,
      isOverflow: false,
      row: 2,
      col: 5,
      azimuthDeg: -15,
      elevationDeg: 0,
      cellHalfAzimDeg: 15,
      cellHalfElevDeg: 7.5,
    }
    expect(GALLERY_DATA.length).toBeGreaterThan(0)

    const wallRadius = 5.8
    const geos = buildCurvedPanelGeometries(0.9, 1.2, 5.5, 'photo', wallSlot, wallRadius)
    applyPanelShape(geos, 1, 1)
    const wallCenter = computeSphericalPosition(
      wallRadius,
      wallSlot.azimuthDeg,
      wallSlot.elevationDeg
    )
    const dummy = new THREE.Object3D()
    dummy.position.copy(wallCenter)
    dummy.lookAt(0, 0, 0)

    const posAttr = geos.screenGeo.attributes.position
    const testWorldPt = new THREE.Vector3()
    const wallCenterRadius = geos.screenGeo.boundingSphere?.radius ?? 0
    expect(wallCenterRadius).toBeGreaterThan(geos.restBoundRadius * 1.5)
    expect(geos.borderGeo.boundingSphere?.radius).toBeCloseTo(wallCenterRadius, 5)
    for (let i = 0; i < posAttr.count; i++) {
      testWorldPt.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i))
      expect(testWorldPt.distanceTo(geos.screenGeo.boundingSphere!.center)).toBeLessThanOrEqual(
        wallCenterRadius + 1e-4
      )
      testWorldPt.applyQuaternion(dummy.quaternion).add(wallCenter)
      expect(testWorldPt.length()).toBeCloseTo(wallRadius, 4)
    }

    const cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 1000)
    const wallMesh = new THREE.Mesh(geos.screenGeo)
    wallMesh.position.copy(wallCenter)
    wallMesh.quaternion.copy(dummy.quaternion)
    wallMesh.updateMatrixWorld()

    cam.position.set(0, 0, 0)
    cam.lookAt(computeSphericalPosition(wallRadius, -62, 0))
    cam.updateMatrixWorld()
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    )
    expect(frustum.intersectsObject(wallMesh)).toBe(true)

    cam.lookAt(computeSphericalPosition(wallRadius, 120, 0))
    cam.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    )
    expect(frustum.intersectsObject(wallMesh)).toBe(false)

    geos.screenGeo.dispose()
    geos.borderGeo.dispose()
    geos.reticleGeo.dispose()
  })
})
