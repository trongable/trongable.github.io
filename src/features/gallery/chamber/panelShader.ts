import * as THREE from 'three'

export interface PanelScreenUniforms {
  [uniform: string]: THREE.IUniform<unknown>
  uMap: { value: THREE.Texture | null }
  uHasMap: { value: boolean }
  uOpacity: { value: number }
  uBrightness: { value: number }
  uBlurVec: { value: THREE.Vector2 }
  uUvScale: { value: THREE.Vector2 }
  uTvBlink: { value: number }
  uThemePrimary: { value: THREE.Color }
}

/**
 * Allocates the per-panel uniform bag shared between `CurvedMediaPanel`,
 * `usePanelTexture`, and `usePanelMotion`.
 */
export function createPanelScreenUniforms(themeColorHex: string): PanelScreenUniforms {
  return {
    uMap: { value: null },
    uHasMap: { value: false },
    uOpacity: { value: 1.0 },
    uBrightness: { value: 1.0 },
    uBlurVec: { value: new THREE.Vector2(0, 0) },
    uUvScale: { value: new THREE.Vector2(1, 1) },
    uTvBlink: { value: 1.0 },
    uThemePrimary: { value: new THREE.Color(themeColorHex) },
  }
}

/**
 * Raw sRGB passthrough shaders for CurvedMediaPanel.
 * Keeps `NoColorSpace` textures in sRGB space (`GL_RGBA8` + `-0.75` LOD bias)
 * to prevent `GL_SRGB8_ALPHA8` linear-light mipmap contrast washout and match
 * the 2D theater viewer 1:1. Supports `object-fit: cover` UV cropping (`uUvScale`)
 * and old CRT television blink-on transitions (`uTvBlink`).
 */
export const SCREEN_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const SCREEN_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform bool uHasMap;
uniform float uOpacity;
uniform float uBrightness;
uniform vec2 uBlurVec;
uniform vec2 uUvScale;
uniform float uTvBlink;
uniform vec3 uThemePrimary;
varying vec2 vUv;

void main() {
  vec2 centered = vUv - 0.5;
  vec2 baseUv = centered * uUvScale + 0.5;

  vec4 texel;
  if (!uHasMap) {
    texel = vec4(0.09, 0.086, 0.114, 1.0);
  } else if (dot(uBlurVec, uBlurVec) < 0.000001) {
    texel = texture2D(uMap, clamp(baseUv, vec2(0.002), vec2(0.998)), -0.75);
  } else {
    // 10-tap asymmetric front-weighted directional blur trailing behind panel motion
    vec4 sum = vec4(0.0);
    float totalWeight = 0.0;
    for (int i = 0; i < 10; i++) {
      float t = float(i) / 9.0;
      float w = 1.0 - 0.65 * t;
      vec2 sampleUv = clamp(baseUv + uBlurVec * t * uUvScale, vec2(0.004), vec2(0.996));
      sum += texture2D(uMap, sampleUv, -0.35) * w;
      totalWeight += w;
    }
    texel = sum / totalWeight;
  }

  vec3 color = texel.rgb * uBrightness;

  // Classic CRT monitor blink-on: pinpoint dot -> horizontal scanline -> vertical snap-open
  if (uTvBlink < 0.999) {
    float halfW;
    float halfH;
    float flash = 0.0;

    if (uTvBlink < 0.06) {
      float dotT = clamp(uTvBlink / 0.06, 0.0, 1.0);
      halfW = 0.025 * dotT;
      halfH = 0.025 * dotT;
      flash = dotT * 0.9;
    } else if (uTvBlink < 0.42) {
      float hT = clamp((uTvBlink - 0.06) / 0.36, 0.0, 1.0);
      halfW = mix(0.025, 0.505, pow(hT, 0.65));
      halfH = 0.016;
      flash = 0.85;
    } else {
      float vT = clamp((uTvBlink - 0.42) / 0.58, 0.0, 1.0);
      float easeV = 1.0 - pow(1.0 - vT, 3.0);
      halfW = 0.505;
      halfH = mix(0.016, 0.505, easeV);
      flash = (1.0 - easeV) * 0.55;
    }

    float dx = abs(centered.x);
    float dy = abs(centered.y);
    if (dx > halfW || dy > halfH || uTvBlink <= 0.001) {
      color = vec3(0.047, 0.043, 0.063);
    } else {
      float edgeY = smoothstep(max(0.0, halfH - 0.025), halfH, dy);
      float edgeX = smoothstep(max(0.0, halfW - 0.025), halfW, dx);
      float phosphorMask = max(flash, max(edgeY, edgeX) * (1.0 - uTvBlink));
      vec3 phosphorColor = mix(uThemePrimary, vec3(1.0), 0.75);
      color = mix(color, phosphorColor, clamp(phosphorMask, 0.0, 1.0));
    }
  }

  gl_FragColor = vec4(color, texel.a * uOpacity);
}
`
