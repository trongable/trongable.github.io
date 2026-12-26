import * as THREE from 'three'

/**
 * Clones a loaded GLTF scene with independent per-mesh material clones and shadow flags.
 */
export function cloneGltfSceneWithMaterials(scene: THREE.Object3D): THREE.Object3D {
  const root = scene.clone(true)
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => m.clone())
      } else if (mesh.material) {
        mesh.material = mesh.material.clone()
      }
      mesh.castShadow = true
      mesh.receiveShadow = true
    }
  })
  return root
}

/**
 * Disposes all cloned materials on a GLTF scene tree while preserving shared `useGLTF` geometries.
 */
export function disposeSceneMaterials(scene: THREE.Object3D): void {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach((m) => m?.dispose())
    }
  })
}
