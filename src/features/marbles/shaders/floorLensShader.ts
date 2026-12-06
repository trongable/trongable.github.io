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
