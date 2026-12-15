import * as THREE from 'three'

const _raySphere = new THREE.Sphere()
const _rayScale = new THREE.Vector3()
const _rayHit = new THREE.Vector3()
const _rayNormal = new THREE.Vector3()

/**
 * O(1) analytical ray-sphere intersection replacing per-triangle raycasting
 * across high-tessellation marble spheres during pointer sweeps.
 */
export const analyticalMarbleRaycast: THREE.Object3D['raycast'] = function (
  this: THREE.Object3D,
  raycaster,
  intersects
) {
  _raySphere.center.setFromMatrixPosition(this.matrixWorld)
  _rayScale.setFromMatrixScale(this.matrixWorld)
  _raySphere.radius = Math.max(_rayScale.x, _rayScale.y, _rayScale.z)

  const hit = raycaster.ray.intersectSphere(_raySphere, _rayHit)
  if (!hit) return

  const distance = raycaster.ray.origin.distanceTo(_rayHit)
  if (distance < raycaster.near || distance > raycaster.far) return

  _rayNormal.subVectors(_rayHit, _raySphere.center).normalize()
  intersects.push({
    distance,
    point: _rayHit.clone(),
    normal: _rayNormal.clone(),
    object: this,
  })
}
