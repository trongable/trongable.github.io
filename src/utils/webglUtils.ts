import type * as THREE from 'three'

/**
 * Clamps WebGL anisotropic filtering to [1..4] with a safe fallback for headless test renderers.
 */
export function getClampedMaxAnisotropy(gl: THREE.WebGLRenderer | undefined): number {
  return Math.min(4, gl?.capabilities?.getMaxAnisotropy?.() ?? 2)
}
