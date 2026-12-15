import * as THREE from 'three'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import {
  DEFAULT_MARBLES_PARAMS,
  MARBLE_WRAP_MODE_INDEX,
  MarblesSceneParams,
} from '@/features/marbles/data/marblesTunerConfig'

export interface OrnamentMarbleUniforms {
  [uniform: string]: THREE.IUniform<unknown>
  uMap: { value: THREE.Texture | null }
  uHasMap: { value: boolean }
  uImageAspect: { value: number }
  uSwirlPhase: { value: number }
  uThemeColor: { value: THREE.Color }
  uWrapMode: { value: number }
  uWrapZoom: { value: number }
  uFisheye: { value: number }
  uSwirlIntensity: { value: number }
  uGloss: { value: number }
  uOpacity: { value: number }
  uGlitchOffset: { value: THREE.Vector2 }
  uGlitchIntensity: { value: number }
}

/**
 * Creates the pre-allocated uniform bag shared by `MarbleBadge` and `MarbleMeshSlot`.
 */
export function createOrnamentMarbleUniforms(
  spec: Pick<MarbleSpec, 'imageAspect' | 'swirlPhase'>,
  primaryColorHex: string,
  params: MarblesSceneParams = DEFAULT_MARBLES_PARAMS
): OrnamentMarbleUniforms {
  return {
    uMap: { value: null },
    uHasMap: { value: false },
    uImageAspect: { value: spec.imageAspect },
    uSwirlPhase: { value: spec.swirlPhase },
    uThemeColor: { value: new THREE.Color(primaryColorHex).convertLinearToSRGB() },
    uWrapMode: { value: MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode] },
    uWrapZoom: { value: params.marbleWrapZoom },
    uFisheye: { value: params.marbleFisheye },
    uSwirlIntensity: { value: params.marbleSwirlIntensity },
    uGloss: { value: params.marbleGloss },
    uOpacity: { value: 1.0 },
    uGlitchOffset: { value: new THREE.Vector2(0, 0) },
    uGlitchIntensity: { value: 0 },
  }
}

/**
 * Configures raw sRGB passthrough, trilinear mipmaps, and clamped anisotropy on a marble texture.
 */
export function configureMarbleTexture(tex: THREE.Texture, maxAnisotropy: number): void {
  tex.colorSpace = THREE.NoColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = maxAnisotropy
}

export const MARBLE_GLITCH_STEP_SECONDS = 0.045
export const MARBLE_GLITCH_SCALE_POP = 1.12
export const MARBLE_DEFAULT_CHROMATIC_STRENGTH = 0.025

/**
 * Updates `uThemeColor` in sRGB space on both the React uniform bag and live material uniforms.
 */
export function syncMarbleThemeUniform(
  uniforms: OrnamentMarbleUniforms,
  mat: THREE.ShaderMaterial | null,
  primaryColorHex: string
): void {
  uniforms.uThemeColor.value.set(primaryColorHex).convertLinearToSRGB()
  if (mat?.uniforms?.uThemeColor) {
    ;(mat.uniforms.uThemeColor.value as THREE.Color).set(primaryColorHex).convertLinearToSRGB()
  }
}

/**
 * Updates the active marble texture uniform (`uMap` / `uHasMap`) on both the uniform bag and live material.
 */
export function setMarbleMapUniform(
  uniforms: OrnamentMarbleUniforms | null,
  mat: THREE.ShaderMaterial | null,
  tex: THREE.Texture | null
): void {
  const hasMap = Boolean(tex)
  if (uniforms) {
    uniforms.uMap.value = tex
    uniforms.uHasMap.value = hasMap
  }
  if (mat?.uniforms) {
    mat.uniforms.uMap.value = tex
    mat.uniforms.uHasMap.value = hasMap
  }
}

/**
 * Syncs texture and spec metadata (`uImageAspect`, `uSwirlPhase`, and optionally `uMap`) onto uniforms and live material.
 */
export function syncMarbleTextureUniforms(
  uniforms: OrnamentMarbleUniforms | null,
  mat: THREE.ShaderMaterial | null,
  spec: Pick<MarbleSpec, 'imageAspect' | 'swirlPhase'>,
  tex: THREE.Texture | null,
  clearWhenNull = false
): void {
  const apply = (bag: Record<string, THREE.IUniform<unknown>>) => {
    bag.uImageAspect.value = spec.imageAspect
    bag.uSwirlPhase.value = spec.swirlPhase
    if (tex) {
      bag.uMap.value = tex
      bag.uHasMap.value = true
    } else if (clearWhenNull) {
      bag.uMap.value = null
      bag.uHasMap.value = false
    }
  }
  if (uniforms) apply(uniforms)
  if (mat?.uniforms) apply(mat.uniforms)
}

/**
 * Syncs tuner parameters and spec properties onto both the uniform bag and live material.
 */
export function syncMarbleParamsUniforms(
  uniforms: OrnamentMarbleUniforms,
  mat: THREE.ShaderMaterial | null,
  spec: Pick<MarbleSpec, 'imageAspect' | 'swirlPhase'>,
  params: MarblesSceneParams
): void {
  const wrapIdx = MARBLE_WRAP_MODE_INDEX[params.marbleWrapMode]
  const apply = (bag: Record<string, THREE.IUniform<unknown>>) => {
    bag.uImageAspect.value = spec.imageAspect
    bag.uSwirlPhase.value = spec.swirlPhase
    bag.uWrapMode.value = wrapIdx
    bag.uWrapZoom.value = params.marbleWrapZoom
    bag.uFisheye.value = params.marbleFisheye
    bag.uSwirlIntensity.value = params.marbleSwirlIntensity
    bag.uGloss.value = params.marbleGloss
  }
  apply(uniforms)
  if (mat?.uniforms) apply(mat.uniforms)
}

/**
 * Activates glitch intensity and randomizes RGB chromatic offset on a marble material.
 */
export function stepMarbleGlitchOffset(
  mat: THREE.ShaderMaterial,
  chromaticStrength: number = MARBLE_DEFAULT_CHROMATIC_STRENGTH
): void {
  if (!mat.uniforms) return
  mat.uniforms.uGlitchIntensity.value = 1.0
  ;(mat.uniforms.uGlitchOffset.value as THREE.Vector2).set(
    THREE.MathUtils.randFloatSpread(chromaticStrength * 2.2),
    THREE.MathUtils.randFloatSpread(chromaticStrength * 0.9)
  )
}

/**
 * Resets glitch intensity and chromatic offset uniforms on a marble material.
 */
export function resetMarbleGlitchUniforms(mat: THREE.ShaderMaterial | null): void {
  if (!mat?.uniforms) return
  mat.uniforms.uGlitchIntensity.value = 0
  ;(mat.uniforms.uGlitchOffset.value as THREE.Vector2).set(0, 0)
}

export const ORNAMENT_MARBLE_VERTEX_SHADER = `
varying vec3 vWorldNormal;
varying vec3 vViewNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;

void main() {
  vLocalPos = normalize(position);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewNormal = normalize(normalMatrix * normal);

  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vViewDir = normalize(cameraPosition - worldPos.xyz);

  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

export const ORNAMENT_MARBLE_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform bool uHasMap;
uniform float uImageAspect;
uniform float uSwirlPhase;
uniform vec3 uThemeColor;

// Tunable photo wrapping & ornament surface parameters
uniform int uWrapMode; // 0 = reflection, 1 = surface, 2 = equirect
uniform float uWrapZoom;
uniform float uFisheye;
uniform float uSwirlIntensity;
uniform float uGloss;
uniform float uOpacity;

// Glitch / hover RGB chromatic aberration uniforms
uniform vec2 uGlitchOffset;
uniform float uGlitchIntensity;

varying vec3 vWorldNormal;
varying vec3 vViewNormal;
varying vec3 vViewDir;
varying vec3 vLocalPos;

const float PI = 3.14159265359;

vec2 mirrorRepeatUv(vec2 uv) {
  return abs(mod(uv - 1.0, 2.0) - 1.0);
}

vec2 computeWrappedUv(vec3 N, vec3 Nv, vec3 V, vec3 lp) {
  float safeAspect = max(0.4, uImageAspect);
  float zoom = max(0.25, uWrapZoom);

  if (uWrapMode == 1) {
    // Surface-locked spherical wrap: photo rotates & tumbles physically with the marble
    float lon = atan(lp.x, lp.z);
    float lat = asin(clamp(lp.y, -1.0, 1.0));
    vec2 sUv = vec2(
      0.5 + (lon / PI) * (1.0 / zoom),
      0.5 + (lat / (PI * 0.5)) * (0.5 * safeAspect / zoom)
    );
    return mirrorRepeatUv(sUv);
  }

  if (uWrapMode == 2) {
    // 360 equirectangular environment reflection
    vec3 R = reflect(-V, N);
    float lon = atan(R.x, -R.z);
    float lat = asin(clamp(R.y, -1.0, 1.0));
    vec2 eUv = vec2(
      0.5 + (lon / PI) * (1.0 / zoom),
      0.5 + (lat / (PI * 0.5)) * (0.5 * safeAspect / zoom)
    );
    return mirrorRepeatUv(eUv);
  }

  // Default (0): curved view-space Christmas ornament fisheye reflection
  vec3 R = reflect(-V, N);
  vec2 reflVec = normalize(vec3(Nv.xy + R.xy * 0.12, max(0.25, Nv.z))).xy;
  float r = length(reflVec);
  vec2 fisheye = reflVec * (0.56 + uFisheye * r * r) / zoom;
  vec2 reflUv = vec2(
    fisheye.x * 0.5 + 0.5,
    fisheye.y * 0.5 * safeAspect + 0.5
  );
  return mirrorRepeatUv(reflUv);
}

vec3 samplePhotoWithAberration(vec2 baseUv) {
  if (!uHasMap) {
    return vec3(0.14, 0.13, 0.18);
  }
  if (uGlitchIntensity <= 0.001) {
    return texture2D(uMap, baseUv, -0.35).rgb;
  }
  // Pure RGB chromatic split during glitch/hover bursts
  vec2 uvR = mirrorRepeatUv(baseUv + uGlitchOffset);
  vec2 uvB = mirrorRepeatUv(baseUv - uGlitchOffset);
  float r = texture2D(uMap, uvR, -0.35).r;
  float g = texture2D(uMap, baseUv, -0.35).g;
  float b = texture2D(uMap, uvB, -0.35).b;
  return vec3(r, g, b);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 Nv = normalize(vViewNormal);
  vec3 V = normalize(vViewDir);
  vec3 lp = normalize(vLocalPos);

  vec2 photoUv = computeWrappedUv(N, Nv, V, lp);
  vec3 reflectedPhoto = samplePhotoWithAberration(photoUv);

  float ndotv = max(dot(N, V), 0.0);
  float centerFacing = smoothstep(0.0, 0.85, ndotv);
  vec3 baseOrnament = reflectedPhoto * (0.52 + 0.56 * centerFacing);

  if (uSwirlIntensity > 0.001) {
    // Rotating glass cat's-eye swirl ribbons tied to vLocalPos so rolling motion is clear
    float phi = atan(lp.z, lp.x);
    float theta = asin(clamp(lp.y, -1.0, 1.0));
    float bandA = smoothstep(0.86, 0.99, sin(phi * 3.0 + theta * 5.0 + uSwirlPhase));
    float bandB = smoothstep(0.91, 0.995, cos(phi * 5.0 - theta * 4.0 - uSwirlPhase * 0.7));
    float equatorGlint = smoothstep(0.92, 1.0, 1.0 - abs(lp.y)) * 0.12;
    float swirlMask = (bandA * 0.95 + bandB * 0.65 + equatorGlint) * uSwirlIntensity;

    vec3 swirlTint = mix(vec3(0.95), uThemeColor, 0.45);
    baseOrnament += swirlTint * swirlMask * (0.35 + 0.65 * ndotv);
  }

  // Studio clearcoat specular hotspots & Schlick Fresnel rim reflection
  vec3 L1 = normalize(vec3(-0.55, 0.85, 0.75));
  vec3 H1 = normalize(L1 + V);
  float specPrimary = pow(max(dot(N, H1), 0.0), 128.0) * 0.95 * uGloss;

  vec3 L2 = normalize(vec3(0.7, 0.45, 0.55));
  vec3 H2 = normalize(L2 + V);
  float specSecondary = pow(max(dot(N, H2), 0.0), 42.0) * 0.30 * uGloss;

  float fresnel = pow(1.0 - ndotv, 3.3);
  vec3 rimColor = mix(vec3(0.85, 0.88, 0.96), uThemeColor, 0.45);

  vec3 finalColor = baseOrnament + vec3(specPrimary) + rimColor * (specSecondary + fresnel * 0.52 * uGloss);

  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), clamp(uOpacity, 0.0, 1.0));
}
`
