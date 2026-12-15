/**
 * Shared GLSL Gaussian floor-lensing vertex warp and uniform helpers for
 * `MeshFloor` (grid + backing plane) and `SkateparkArena` (ramps + booster pads).
 */
import * as THREE from 'three'
import {
  DEFAULT_MARBLES_PARAMS,
  MarblesSceneParams,
} from '@/features/marbles/data/marblesTunerConfig'
import {
  computeEffectiveFloorAmplitude,
  resolveFloorLensSign,
} from '@/features/marbles/math/marbleFloorSurface'

export const FLOOR_LENS_UNIFORMS_GLSL = `
uniform vec2 uCursorXZ;
uniform float uCursorActive;
uniform float uLensStrength;
uniform float uLensRadius;
uniform float uLensSign;

float computeFloorLensDisplacement(vec2 worldXZ) {
  if (uCursorActive <= 0.001 || uLensStrength <= 0.0001 || abs(uLensSign) <= 0.001) {
    return 0.0;
  }
  float dist = length(worldXZ - uCursorXZ);
  float r = max(0.5, uLensRadius);
  float gaussian = exp(-(dist * dist) / (2.0 * r * r));
  return gaussian * uLensStrength * uCursorActive * uLensSign;
}
`

export interface FloorLensUniformBag {
  uCursorXZ: { value: THREE.Vector2 }
  uCursorActive: { value: number }
  uLensStrength: { value: number }
  uLensRadius: { value: number }
  uLensSign: { value: number }
}

/** Creates the pre-allocated floor-lens uniform entries shared across floor & skatepark shaders. */
export function createFloorLensUniforms(
  params: MarblesSceneParams = DEFAULT_MARBLES_PARAMS
): FloorLensUniformBag {
  const isOff = params.floorLensMode === 'off'
  return {
    uCursorXZ: { value: new THREE.Vector2(0, 0) },
    uCursorActive: { value: 0 },
    uLensStrength: {
      value: isOff
        ? 0
        : computeEffectiveFloorAmplitude(params.floorLensStrength, params.floorGravityWellStrength),
    },
    uLensRadius: { value: params.floorLensRadius },
    uLensSign: { value: resolveFloorLensSign(params.floorLensMode) },
  }
}

/** Syncs static tuner lens parameters (`mode`, `strength`, `radius`, `gravityWellStrength`) into a material/uniform bag. */
export function syncFloorLensConfigUniforms(
  uniforms: Record<string, THREE.IUniform<unknown>> | undefined,
  params: MarblesSceneParams
): void {
  if (!uniforms) return
  const isOff = params.floorLensMode === 'off'
  const strength = isOff
    ? 0
    : computeEffectiveFloorAmplitude(params.floorLensStrength, params.floorGravityWellStrength)
  const sign = resolveFloorLensSign(params.floorLensMode)

  if (uniforms.uLensStrength) uniforms.uLensStrength.value = strength
  if (uniforms.uLensRadius) uniforms.uLensRadius.value = params.floorLensRadius
  if (uniforms.uLensSign) uniforms.uLensSign.value = sign
}

/** Syncs per-frame cursor XZ and damped intensity into a material's uniforms. */
export function syncFloorLensFrameUniforms(
  uniforms: Record<string, THREE.IUniform<unknown>> | undefined,
  intensity: number,
  cursorX: number,
  cursorZ: number,
  updateCursorXZ: boolean
): void {
  if (!uniforms) return
  if (uniforms.uCursorActive) uniforms.uCursorActive.value = intensity
  if (updateCursorXZ && uniforms.uCursorXZ) {
    ;(uniforms.uCursorXZ.value as THREE.Vector2).set(cursorX, cursorZ)
  }
}

const FLOOR_VERTEX_SHADER = `
varying vec3 vWorldPos;
${FLOOR_LENS_UNIFORMS_GLSL}

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y += computeFloorLensDisplacement(wp.xz);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

const FLOOR_FRAGMENT_SHADER = `
uniform vec3 uColor;
uniform float uFadeExpansion;
varying vec3 vWorldPos;
void main() {
  vec2 center = mix(vec2(0.0, 1.0), vec2(0.0, -2.3), uFadeExpansion);
  float inner = mix(6.0, 18.5, uFadeExpansion);
  float outer = mix(15.5, 28.0, uFadeExpansion);
  float dist = length(vWorldPos.xz - center);
  float fade = 1.0 - smoothstep(inner, outer, dist);
  if (fade < 0.01) discard;
  gl_FragColor = vec4(uColor, fade * 0.34);
  #include <colorspace_fragment>
}
`

const FLOOR_BACKING_FRAGMENT_SHADER = `
uniform vec3 uBackingColor;
uniform float uOpacity;
void main() {
  gl_FragColor = vec4(uBackingColor, uOpacity);
  #include <colorspace_fragment>
}
`

export interface FloorMaterials {
  gridMat: THREE.ShaderMaterial
  backingMat: THREE.ShaderMaterial
}

/**
 * Creates the grid wireframe and semi-opaque backing `ShaderMaterial` pair for `MeshFloor`.
 */
export function createFloorMaterials(
  primaryColorHex: string,
  params: MarblesSceneParams = DEFAULT_MARBLES_PARAMS,
  skateparkActive = false
): FloorMaterials {
  const gridMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX_SHADER,
    fragmentShader: FLOOR_FRAGMENT_SHADER,
    uniforms: {
      uColor: { value: new THREE.Color(primaryColorHex) },
      uFadeExpansion: { value: skateparkActive ? 1.0 : 0.0 },
      ...createFloorLensUniforms(params),
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })

  const backingMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX_SHADER,
    fragmentShader: FLOOR_BACKING_FRAGMENT_SHADER,
    uniforms: {
      uBackingColor: { value: new THREE.Color('#15141a') },
      uOpacity: { value: 0.85 },
      ...createFloorLensUniforms(params),
    },
    transparent: true,
    depthWrite: false,
  })

  return { gridMat, backingMat }
}

/**
 * Updates the floor grid line tint when the active theme changes.
 */
export function syncFloorThemeUniform(
  gridMat: THREE.ShaderMaterial,
  primaryColorHex: string
): void {
  ;(gridMat.uniforms.uColor.value as THREE.Color).set(primaryColorHex)
}
