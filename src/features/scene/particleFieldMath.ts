import * as THREE from 'three'

/**
 * Pure starfield color and spherical position buffer builders for `ParticleField`.
 */
export function computeStarColors(
  count: number,
  primaryColor: string,
  particleMeta: Float32Array
): Float32Array {
  const target = new Float32Array(count * 3)
  const baseColor = new THREE.Color(primaryColor)

  for (let i = 0; i < count; i++) {
    const brightness = particleMeta[i * 3]
    const whiteCore = particleMeta[i * 3 + 1]
    const jitter = particleMeta[i * 3 + 2]

    // Mix base color with white-hot core and apply brightness & jitter
    const r =
      brightness *
      THREE.MathUtils.clamp(THREE.MathUtils.lerp(baseColor.r, 1.0, whiteCore) + jitter, 0, 1)
    const g =
      brightness *
      THREE.MathUtils.clamp(THREE.MathUtils.lerp(baseColor.g, 1.0, whiteCore) + jitter, 0, 1)
    const b =
      brightness *
      THREE.MathUtils.clamp(THREE.MathUtils.lerp(baseColor.b, 1.0, whiteCore) + jitter, 0, 1)

    target[i * 3] = r
    target[i * 3 + 1] = g
    target[i * 3 + 2] = b
  }

  return target
}

export function buildStarFieldBuffers(count: number): [Float32Array, Float32Array] {
  const pos = new Float32Array(count * 3)
  const meta = new Float32Array(count * 3) // [brightness, whiteCore, jitter]

  for (let i = 0; i < count; i++) {
    // Mid-depth cosmic sphere (13 to 30 units away)
    const r = 13 + Math.random() * 17
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)

    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    pos[i * 3 + 2] = r * Math.cos(phi)

    meta[i * 3] = 0.70 + Math.random() * 0.30
    meta[i * 3 + 1] = 0.15 + Math.random() * 0.30
    meta[i * 3 + 2] = (Math.random() - 0.5) * 0.08
  }

  return [pos, meta]
}

/**
 * Smoothly lerps live GPU star color buffer toward `targetColors` in-place.
 * Returns `true` if any channel changed this frame.
 */
export function stepStarColorLerp(
  colorArray: Float32Array,
  targetColors: Float32Array,
  count: number,
  lerpSpeed: number
): boolean {
  let hasChanges = false
  const len = count * 3

  for (let i = 0; i < len; i++) {
    const diff = targetColors[i] - colorArray[i]
    if (Math.abs(diff) > 0.002) {
      colorArray[i] += diff * lerpSpeed
      hasChanges = true
    } else if (diff !== 0) {
      colorArray[i] = targetColors[i]
      hasChanges = true
    }
  }

  return hasChanges
}
